const { TfIdf } = require('natural/lib/natural/tfidf');
const Event = require('../models/Event');
const StudentProfile = require('../models/StudentProfile');
const logger = require('../utils/logger');

const CITY_BOOST_SCORE = 0.25; // 25% boost for events located in student's city

/**
 * Computes Cosine Similarity between two term-weight vectors.
 *
 * @param {Object.<string, number>} vecA
 * @param {Object.<string, number>} vecB
 * @returns {number} Cosine similarity between 0.0 and 1.0
 */
function calculateCosineSimilarity(vecA, vecB) {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (const term in vecA) {
    const valA = vecA[term] || 0;
    const valB = vecB[term] || 0;
    dotProduct += valA * valB;
    normA += valA * valA;
  }

  for (const term in vecB) {
    const valB = vecB[term] || 0;
    normB += valB * valB;
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Converts natural TfIdf listTerms into a term-weight dictionary.
 *
 * @param {Array<{term: string, tfidf: number}>} termList
 * @returns {Object.<string, number>}
 */
function termsToVector(termList) {
  const vec = {};
  if (Array.isArray(termList)) {
    for (const item of termList) {
      if (item && item.term) {
        vec[item.term] = item.tfidf || 0;
      }
    }
  }
  return vec;
}

/**
 * Builds composite text representation of a student profile for vectorization.
 * Emphasizes skill tags and interests.
 *
 * @param {Object} studentProfile
 * @returns {string}
 */
function buildStudentText(studentProfile) {
  if (!studentProfile) return '';
  const parts = [];

  if (Array.isArray(studentProfile.skillTags) && studentProfile.skillTags.length > 0) {
    // Weight skills double
    const skills = studentProfile.skillTags.join(' ');
    parts.push(skills, skills);
  }

  if (Array.isArray(studentProfile.interests) && studentProfile.interests.length > 0) {
    parts.push(studentProfile.interests.join(' '));
  }

  if (studentProfile.department) {
    parts.push(studentProfile.department);
  }

  return parts.join(' ').toLowerCase().trim();
}

/**
 * Builds composite text representation of an event document for vectorization.
 *
 * @param {Object} event
 * @returns {string}
 */
function buildEventText(event) {
  const parts = [];

  if (event.title) parts.push(event.title);
  if (event.description) parts.push(event.description);

  if (Array.isArray(event.skillTags) && event.skillTags.length > 0) {
    const tagStrings = event.skillTags
      .map((tag) => {
        if (typeof tag === 'object' && tag !== null) {
          return `${tag.name || ''} ${tag.category || ''}`;
        }
        return String(tag);
      })
      .join(' ');
    // Weight event skill tags double
    parts.push(tagStrings, tagStrings);
  }

  return parts.join(' ').toLowerCase().trim();
}

/**
 * Fetches trending and popular events as fallback.
 *
 * @param {number} limit
 * @param {Array<string|import('mongoose').Types.ObjectId>} excludeIds
 * @returns {Promise<Array<Object>>}
 */
async function getTrendingEvents(limit = 10, excludeIds = []) {
  const filter = {
    status: 'Published',
    startDate: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, // Current or upcoming
  };

  if (excludeIds.length > 0) {
    filter._id = { $nin: excludeIds };
  }

  const trendingEvents = await Event.find(filter)
    .sort({ currentVolunteers: -1, startDate: 1 })
    .limit(limit)
    .populate('skillTags', 'name category')
    .populate('ngoProfileId', 'organizationName city');

  return trendingEvents.map((event) => {
    const obj = event.toObject();
    obj.similarityScore = 0;
    obj.recommendationScore = 0.15; // Baseline popularity score
    obj.isCityMatched = false;
    obj.isTrendingFallback = true;
    obj.matchReasons = ['Trending volunteering opportunity in high demand'];
    return obj;
  });
}

/**
 * Recommends events for a given student using TF-IDF vectorization and cosine similarity.
 * Applies city boost and falls back to trending events when appropriate.
 *
 * @param {string} studentUserId - User ID of the student
 * @param {Object} [options]
 * @param {number} [options.limit=10] - Number of recommendations to return
 * @returns {Promise<{ recommendations: Array<Object>, meta: Object }>}
 */
async function getRecommendationsForStudent(studentUserId, options = {}) {
  const startTime = Date.now();
  const limit = Math.min(parseInt(options.limit, 10) || 10, 50);

  // 1. Fetch student profile
  const studentProfile = await StudentProfile.findOne({ userId: studentUserId });

  const studentCity = (studentProfile?.city || '').toLowerCase().trim();
  const studentText = buildStudentText(studentProfile);

  // 2. Fetch all published upcoming events
  const events = await Event.find({
    status: 'Published',
    startDate: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
  })
    .populate('skillTags', 'name category')
    .populate('ngoProfileId', 'organizationName city')
    .lean();

  // If no events found or student text is completely empty, fallback immediately
  if (!events || events.length === 0 || !studentText) {
    const trending = await getTrendingEvents(limit);
    const executionTimeMs = Date.now() - startTime;
    return {
      recommendations: trending.slice(0, limit),
      meta: {
        strategy: 'trending_fallback',
        total: trending.length,
        executionTimeMs,
      },
    };
  }

  // 3. Build TF-IDF model
  const tfidf = new TfIdf();

  // Document 0 is the Student Profile
  tfidf.addDocument(studentText);

  // Documents 1..N are the Events
  for (const event of events) {
    tfidf.addDocument(buildEventText(event));
  }

  // Extract student vector
  const studentVector = termsToVector(tfidf.listTerms(0));

  // 4. Compute similarity and apply city boost for each event
  const scoredEvents = [];

  events.forEach((event, idx) => {
    const docIndex = idx + 1;
    const eventVector = termsToVector(tfidf.listTerms(docIndex));

    const cosineSim = calculateCosineSimilarity(studentVector, eventVector);

    const eventCity = (event.location?.city || '').toLowerCase().trim();
    const isCityMatched = Boolean(studentCity && eventCity && studentCity === eventCity);

    // Apply city boost: Add boost if same city
    const finalScore = cosineSim + (isCityMatched ? CITY_BOOST_SCORE : 0);

    const matchReasons = [];
    if (cosineSim > 0.05) {
      matchReasons.push('Matched skills and volunteer interests');
    }
    if (isCityMatched) {
      matchReasons.push(`Located in your city (${event.location.city})`);
    }

    scoredEvents.push({
      ...event,
      similarityScore: parseFloat(cosineSim.toFixed(4)),
      recommendationScore: parseFloat(finalScore.toFixed(4)),
      isCityMatched,
      isTrendingFallback: false,
      matchReasons,
    });
  });

  // 5. Filter out events with zero similarity and rank by final recommendationScore
  let rankedEvents = scoredEvents
    .filter((e) => e.recommendationScore > 0)
    .sort((a, b) => b.recommendationScore - a.recommendationScore);

  let strategy = 'ai_personalized';

  // 6. Trending fallback if we have insufficient matches
  if (rankedEvents.length < limit) {
    const existingIds = rankedEvents.map((e) => e._id.toString());
    const needed = limit - rankedEvents.length;
    const trending = await getTrendingEvents(needed, existingIds);

    if (rankedEvents.length === 0) {
      strategy = 'trending_fallback';
      rankedEvents = trending;
    } else {
      strategy = 'ai_personalized_blended';
      rankedEvents = rankedEvents.concat(trending);
    }
  }

  const finalRecommendations = rankedEvents.slice(0, limit);
  const executionTimeMs = Date.now() - startTime;

  logger.info(
    `Recommendations generated for student ${studentUserId}: ${finalRecommendations.length} items (${executionTimeMs}ms)`
  );

  return {
    recommendations: finalRecommendations,
    meta: {
      strategy,
      total: finalRecommendations.length,
      studentCity: studentProfile?.city || null,
      executionTimeMs,
    },
  };
}

module.exports = {
  calculateCosineSimilarity,
  getRecommendationsForStudent,
  getTrendingEvents,
};
