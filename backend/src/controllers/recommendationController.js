const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { getRecommendationsForStudent } = require('../services/recommendationService');

/**
 * @route   GET /api/v1/recommendations
 * @desc    Get AI-ranked event recommendations for the authenticated student
 *          using TF-IDF vectorization, Cosine Similarity, and City Boost.
 * @access  Private (Student only - studentId extracted strictly from JWT)
 */
const getRecommendations = asyncHandler(async (req, res) => {
  const studentId = req.user.id;
  const { limit } = req.query;

  const result = await getRecommendationsForStudent(studentId, { limit });

  return sendSuccess(
    res,
    result,
    'Event recommendations retrieved successfully'
  );
});

module.exports = {
  getRecommendations,
};
