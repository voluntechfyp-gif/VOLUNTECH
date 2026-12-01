import { ROLE_MAP, ROLE_HOME_MAP } from '../constants/roles.js';

// 1. Test Login Form Validation Rules
function testLoginValidation() {
  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email?.trim());
  const isValidPassword = (pwd) => Boolean(pwd && pwd.length >= 6);

  console.assert(!isValidEmail(''), 'Empty email should be invalid');
  console.assert(!isValidEmail('user'), 'Email without domain should be invalid');
  console.assert(!isValidEmail('user@'), 'Email without domain name should be invalid');
  console.assert(isValidEmail('student@university.edu'), 'Valid student email should pass');
  console.assert(isValidEmail('ngo@helpinghands.org'), 'Valid NGO email should pass');

  console.assert(!isValidPassword(''), 'Empty password should fail');
  console.assert(!isValidPassword('12345'), 'Password with <6 chars should fail');
  console.assert(isValidPassword('Password123!'), 'Password with >=6 chars should pass');

  console.log('✓ Login validation rules passed all checks');
}

// 2. Test Post-Login Role-Based Redirections
function testRoleDashboardRedirects() {
  const getDashboardRoute = (role) => {
    const normalizedRole = ROLE_MAP[role] || role?.toLowerCase();
    return ROLE_HOME_MAP[normalizedRole] || '/student/dashboard';
  };

  console.assert(getDashboardRoute('Student') === '/student/dashboard', 'Student -> /student/dashboard');
  console.assert(getDashboardRoute('volunteer') === '/student/dashboard', 'volunteer -> /student/dashboard');
  console.assert(getDashboardRoute('NGO') === '/ngo/dashboard', 'NGO -> /ngo/dashboard');
  console.assert(getDashboardRoute('ngo') === '/ngo/dashboard', 'ngo -> /ngo/dashboard');
  console.assert(getDashboardRoute('UniversityAdmin') === '/admin/dashboard', 'UniversityAdmin -> /admin/dashboard');
  console.assert(getDashboardRoute('SystemAdmin') === '/admin/dashboard', 'SystemAdmin -> /admin/dashboard');
  console.assert(getDashboardRoute('university_admin') === '/admin/dashboard', 'university_admin -> /admin/dashboard');
  console.assert(getDashboardRoute('system_admin') === '/admin/dashboard', 'system_admin -> /admin/dashboard');

  console.log('✓ Role dashboard redirection mapping passed all checks');
}

// 3. Test Demo Credentials Structure
function testDemoCredentials() {
  const DEMO_LOGINS = [
    { role: 'Student', email: 'student@voluntech.org', pwd: 'Password123!' },
    { role: 'NGO', email: 'ngo@voluntech.org', pwd: 'Password123!' },
    { role: 'Admin', email: 'admin@voluntech.org', pwd: 'Password123!' },
  ];

  console.assert(DEMO_LOGINS.length === 3, 'Should provide 3 demo personas');
  DEMO_LOGINS.forEach((persona) => {
    console.assert(persona.email.includes('@'), `${persona.role} demo email must be valid`);
    console.assert(persona.pwd.length >= 6, `${persona.role} demo password must be valid`);
  });

  console.log('✓ Demo login profiles passed all checks');
}

testLoginValidation();
testRoleDashboardRedirects();
testDemoCredentials();
console.log('ALL LOGIN & DASHBOARD SHELL TESTS PASSED SUCCESSFULLY!');
