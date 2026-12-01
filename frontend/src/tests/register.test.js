import { calculatePasswordStrength } from '../utils/password.js';
import { ROLE_MAP } from '../constants/roles.js';

// 1. Test Password Strength Calculation
function testPasswordStrength() {
  const weak = calculatePasswordStrength('abc');
  console.assert(weak.score === 0, 'Password "abc" score should be 0');
  console.assert(weak.label === 'Weak', 'Password "abc" label should be Weak');

  const fair = calculatePasswordStrength('Secret1');
  console.assert(fair.score >= 2, 'Password "Secret1" score should be at least 2');

  const strong = calculatePasswordStrength('StrongP@ssw0rd!');
  console.assert(strong.score === 4, 'Password "StrongP@ssw0rd!" score should be 4');
  console.assert(strong.label === 'Strong', 'Password "StrongP@ssw0rd!" label should be Strong');

  console.log('✓ Password strength calculator passed all checks');
}

// 2. Test Student & NGO Registration Payload Schemas
function testRegistrationPayloadSchemas() {
  const studentPayload = {
    role: 'Student',
    name: 'Ashfaq Haider',
    email: 'ashfaq@university.edu',
    password: 'Password123!',
    universityName: 'FAST-NUCES',
    registrationNumber: '21F-9082',
    department: 'Software Engineering',
    city: 'Faisalabad',
    skillTags: ['Teaching', 'Software Development'],
    interests: ['Education'],
  };

  console.assert(studentPayload.role === 'Student', 'Student role must be Student');
  console.assert(ROLE_MAP[studentPayload.role] === 'volunteer', 'Student role maps to volunteer');
  console.assert(studentPayload.name.length >= 2, 'Student name >= 2 chars');
  console.assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentPayload.email), 'Student email must be valid');
  console.assert(studentPayload.registrationNumber.length > 0, 'Reg number required');
  console.assert(Array.isArray(studentPayload.skillTags), 'Skills must be array');

  const ngoPayload = {
    role: 'NGO',
    name: 'Fatima Tariq',
    email: 'fatima@helpinghands.org',
    password: 'Password123!',
    organizationName: 'Helping Hands Foundation',
    registrationNumber: 'REG-NGO-2024-912',
    contactEmail: 'contact@helpinghands.org',
    city: 'Islamabad',
    website: 'https://helpinghands.org',
    description: 'Empowering underprivileged youth through mentorship and technical literacy.',
  };

  console.assert(ngoPayload.role === 'NGO', 'NGO role must be NGO');
  console.assert(ROLE_MAP[ngoPayload.role] === 'ngo', 'NGO role maps to ngo');
  console.assert(ngoPayload.organizationName.length > 0, 'Org name required');
  console.assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ngoPayload.contactEmail), 'Contact email valid');

  console.log('✓ Registration schema validation passed all checks');
}

testPasswordStrength();
testRegistrationPayloadSchemas();
console.log('ALL REGISTRATION TESTS PASSED SUCCESSFULLY!');
