import assert from 'node:assert/strict';
import {
  VERIFY_STATES,
  DEMO_SAMPLE_VALID_ID,
  DEMO_SAMPLE_TAMPERED_ID,
  DEMO_VERIFIED_TRANSCRIPTS,
  extractTrackingIdFromQrInput,
  normalizeVerificationResponse,
  formatVerificationError,
} from '../utils/transcriptVerification.js';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}\n   -> ${err.message}`);
  }
}

console.log('\nVT-FE-20 Public Transcript Verification Portal Tests\n');

test('extractTrackingIdFromQrInput parses raw UUIDs, portal URLs, API URLs, and JSON QR payloads', () => {
  const uuid = '550e8400-e29b-41d4-a716-446655440000';
  assert.deepEqual(extractTrackingIdFromQrInput(uuid), {
    valid: true,
    trackingId: uuid,
    error: null,
  });

  const portalUrl = `https://voluntech.edu.pk/portfolio/verify/${uuid}`;
  assert.equal(extractTrackingIdFromQrInput(portalUrl).trackingId, uuid);

  const apiUrl = `http://localhost:5000/api/v1/portfolio/verify/${uuid}?source=qr`;
  assert.equal(extractTrackingIdFromQrInput(apiUrl).trackingId, uuid);

  const shortVerifyUrl = '/verify/VT-2026-000452';
  assert.equal(extractTrackingIdFromQrInput(shortVerifyUrl).trackingId, 'VT-2026-000452');

  const jsonQr = JSON.stringify({ trackingId: 'VT-2026-998877', issuer: 'VolunTech' });
  assert.equal(extractTrackingIdFromQrInput(jsonQr).trackingId, 'VT-2026-998877');

  assert.equal(extractTrackingIdFromQrInput('   ').valid, false);
  assert.equal(extractTrackingIdFromQrInput('{bad-json}').valid, false);
  assert.equal(extractTrackingIdFromQrInput('https://voluntech.local/about').valid, false);
});

test('normalizeVerificationResponse handles AUTHENTIC_VERIFIED credentials cleanly', () => {
  const sample = DEMO_VERIFIED_TRANSCRIPTS[DEMO_SAMPLE_VALID_ID];
  const vm = normalizeVerificationResponse({ success: true, data: sample });

  assert.equal(vm.state, VERIFY_STATES.VERIFIED);
  assert.equal(vm.isValid, true);
  assert.equal(vm.statusLabel, 'AUTHENTIC_VERIFIED');
  assert.equal(vm.transcript.studentName, 'Ashfaq Haider Khan');
  assert.equal(vm.transcript.totalApprovedHours, 52);
  assert.equal(vm.transcript.badges.length, 1);
  assert.equal(vm.transcript.verifiedEventsCount, 3);
});

test('normalizeVerificationResponse flags TAMPERED_INVALID records with warning state', () => {
  const tampered = DEMO_VERIFIED_TRANSCRIPTS[DEMO_SAMPLE_TAMPERED_ID];
  const vm = normalizeVerificationResponse({ success: true, data: tampered });

  assert.equal(vm.state, VERIFY_STATES.TAMPERED);
  assert.equal(vm.isValid, false);
  assert.equal(vm.statusLabel, 'TAMPERED_INVALID');
  assert.ok(vm.title.includes('Mismatch'));
});

test('formatVerificationError distinguishes 404 TRANSCRIPT_NOT_FOUND from network errors', () => {
  const notFound = formatVerificationError(
    { statusCode: 404, code: 'TRANSCRIPT_NOT_FOUND' },
    'NON-EXISTENT-99'
  );
  assert.equal(notFound.state, VERIFY_STATES.NOT_FOUND);
  assert.equal(notFound.statusLabel, 'TRANSCRIPT_NOT_FOUND');
  assert.ok(notFound.subtitle.includes('NON-EXISTENT-99'));

  const networkErr = formatVerificationError(
    { message: 'Network Error' },
    'VT-2026-000452'
  );
  assert.equal(networkErr.state, VERIFY_STATES.ERROR);
  assert.equal(networkErr.statusLabel, 'VERIFICATION_UNAVAILABLE');
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
