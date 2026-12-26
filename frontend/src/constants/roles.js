/**
 * Normalized Role Dictionary
 * Maps backend schema role strings and frontend short keys interchangeably.
 */
export const USER_ROLES = {
  VOLUNTEER: 'volunteer',
  NGO: 'ngo',
  UNIVERSITY_ADMIN: 'university_admin',
  SYSTEM_ADMIN: 'system_admin',
};

export const ROLE_MAP = {
  // Backend models (PascalCase)
  Student: 'volunteer',
  NGO: 'ngo',
  UniversityAdmin: 'university_admin',
  SystemAdmin: 'system_admin',
  // Frontend aliases (lowercase)
  volunteer: 'volunteer',
  ngo: 'ngo',
  university_admin: 'university_admin',
  system_admin: 'system_admin',
};

/**
 * Route home mapping based on normalized role
 */
export const ROLE_HOME_MAP = {
  volunteer: '/student/dashboard',
  ngo: '/ngo/dashboard',
  university_admin: '/admin/dashboard',
  system_admin: '/admin/dashboard',
};

/**
 * Checks whether a return URL matches the user's normalized role so switching
 * accounts on /login never redirects to another role's restricted portal.
 */
export function isRouteAllowedForRole(pathname, normalizedRole) {
  if (!pathname || !normalizedRole) return false;
  if (pathname.startsWith('/student')) return normalizedRole === USER_ROLES.VOLUNTEER;
  if (pathname.startsWith('/ngo')) return normalizedRole === USER_ROLES.NGO;
  if (pathname.startsWith('/admin')) {
    return (
      normalizedRole === USER_ROLES.UNIVERSITY_ADMIN ||
      normalizedRole === USER_ROLES.SYSTEM_ADMIN
    );
  }
  return true;
}
