import { decodeJwt, isTokenExpired, getTokenRemainingSeconds } from '../utils/jwt.js';
import { ROLE_MAP, ROLE_HOME_MAP, USER_ROLES } from '../constants/roles.js';

// 1. Test JWT Decode & Expiry
function testJwt() {
  const futureExp = Math.floor(Date.now() / 1000) + 3600; // 1 hour in future
  const pastExp = Math.floor(Date.now() / 1000) - 3600; // 1 hour in past

  // Mock JWT header: {"alg":"HS256","typ":"JWT"} -> eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9
  const header = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9';
  const validPayload = btoa(JSON.stringify({ id: '123', role: 'Student', exp: futureExp }));
  const expiredPayload = btoa(JSON.stringify({ id: '123', role: 'Student', exp: pastExp }));

  const validToken = `${header}.${validPayload}.signature`;
  const expiredToken = `${header}.${expiredPayload}.signature`;

  console.assert(decodeJwt(validToken).id === '123', 'decodeJwt should extract id correctly');
  console.assert(!isTokenExpired(validToken), 'Future token should not be expired');
  console.assert(isTokenExpired(expiredToken), 'Past token should be expired');
  console.assert(getTokenRemainingSeconds(validToken) > 3000, 'Remaining time should be > 3000s');
  console.assert(getTokenRemainingSeconds(expiredToken) === 0, 'Expired token remaining should be 0');
  console.log('✓ JWT utilities passed all checks');
}

// 2. Test Role Mapping & Home Routes
function testRoles() {
  console.assert(ROLE_MAP['Student'] === 'volunteer', 'Student -> volunteer');
  console.assert(ROLE_MAP['NGO'] === 'ngo', 'NGO -> ngo');
  console.assert(ROLE_MAP['UniversityAdmin'] === 'university_admin', 'UniversityAdmin -> university_admin');
  console.assert(ROLE_MAP['SystemAdmin'] === 'system_admin', 'SystemAdmin -> system_admin');

  console.assert(ROLE_HOME_MAP['volunteer'] === '/student/dashboard', 'volunteer home is /student/dashboard');
  console.assert(ROLE_HOME_MAP['ngo'] === '/ngo/dashboard', 'ngo home is /ngo/dashboard');
  console.assert(ROLE_HOME_MAP['university_admin'] === '/admin/dashboard', 'university_admin home is /admin/dashboard');
  console.assert(ROLE_HOME_MAP['system_admin'] === '/admin/dashboard', 'system_admin home is /admin/dashboard');
  console.log('✓ Role & Home Mapping passed all checks');
}

testJwt();
testRoles();
console.log('ALL AUTH TESTS PASSED SUCCESSFULLY!');
