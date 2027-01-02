/**
 * Maps common Pakistani university abbreviations and full names so
 * UniversityAdmin queries match students regardless of short or long spelling.
 */

const UNIVERSITY_ALIAS_GROUPS = [
  ['ucp', 'university of central punjab', 'university of central punjab (ucp)'],
  ['nust', 'national university of sciences and technology', 'national university of sciences and technology (nust)'],
  ['fast', 'fast-nuces', 'fast nuces', 'national university of computer and emerging sciences'],
  ['comsats', 'comsats university', 'comsats university islamabad'],
  ['uet', 'uet lahore', 'university of engineering and technology'],
  ['uaf', 'university of agriculture faisalabad'],
  ['lums', 'lahore university of management sciences'],
  ['giki', 'ghulam ishaq khan institute'],
];

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds a MongoDB filter object for StudentProfile.universityName matching
 * both the admin's exact university string and known campus aliases.
 *
 * @param {string|null} universityName
 * @returns {Object}
 */
function buildUniversityFilter(universityName) {
  if (!universityName) return {};
  const normalized = String(universityName).trim().toLowerCase();
  if (!normalized) return {};

  const matchedGroup = UNIVERSITY_ALIAS_GROUPS.find((group) => group.includes(normalized));
  if (matchedGroup) {
    return {
      universityName: {
        $in: matchedGroup.map((alias) => new RegExp(`^${escapeRegex(alias)}$`, 'i')),
      },
    };
  }

  return {
    universityName: new RegExp(`^${escapeRegex(universityName.trim())}$`, 'i'),
  };
}

module.exports = {
  buildUniversityFilter,
};
