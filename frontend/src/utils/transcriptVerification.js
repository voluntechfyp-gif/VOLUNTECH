/**
 * Pure Utilities for Public Transcript Verification Portal (VT-FE-20)
 * Extracts Tracking UUIDs from URLs, QR payloads, JSON, or raw input,
 * normalizes GET /api/v1/portfolio/verify/:trackingId responses, and
 * supplies offline demo credentials matching backend Transcript schema.
 */

export const VERIFY_STATES = {
  IDLE: 'idle',
  LOADING: 'loading',
  VERIFIED: 'verified',
  TAMPERED: 'tampered',
  NOT_FOUND: 'not_found',
  ERROR: 'error',
};

export const DEMO_SAMPLE_VALID_ID = '550e8400-e29b-41d4-a716-446655440000';
export const DEMO_SAMPLE_TAMPERED_ID = 'TAMPERED-TEST-001';

export const DEMO_VERIFIED_TRANSCRIPTS = {
  '550e8400-e29b-41d4-a716-446655440000': {
    isValid: true,
    status: 'AUTHENTIC_VERIFIED',
    transcript: {
      trackingId: '550e8400-e29b-41d4-a716-446655440000',
      studentName: 'Ashfaq Haider Khan',
      universityName: 'National University of Sciences & Technology (NUST)',
      registrationNumber: 'NUST-22-SE-042',
      department: 'Software Engineering',
      totalApprovedHours: 52,
      badges: [
        { name: 'Bronze', hoursThreshold: 50, awardedAt: '2025-10-12T15:30:00.000Z' },
      ],
      verifiedEventsCount: 3,
      verifiedEvents: [
        {
          title: 'Code for Good Hackathon',
          organizationName: 'TechBridge NGO',
          hoursAwarded: 18,
          completedAt: '2025-10-12T15:00:00.000Z',
        },
        {
          title: 'Youth STEM Mentorship Drive',
          organizationName: 'EduFuture Foundation',
          hoursAwarded: 22,
          completedAt: '2025-09-05T16:30:00.000Z',
        },
        {
          title: 'Margalla Hills Plantation Drive',
          organizationName: 'GreenEarth Initiative',
          hoursAwarded: 12,
          completedAt: '2025-08-20T13:00:00.000Z',
        },
      ],
      issuedAt: '2026-11-26T10:00:00.000Z',
    },
  },
  'VT-2026-000452': {
    isValid: true,
    status: 'AUTHENTIC_VERIFIED',
    transcript: {
      trackingId: 'VT-2026-000452',
      studentName: 'Ashfaq Haider Khan',
      universityName: 'National University of Sciences & Technology (NUST)',
      registrationNumber: 'NUST-22-SE-042',
      department: 'Software Engineering',
      totalApprovedHours: 52,
      badges: [
        { name: 'Bronze', hoursThreshold: 50, awardedAt: '2025-10-12T15:30:00.000Z' },
      ],
      verifiedEventsCount: 2,
      verifiedEvents: [
        {
          title: 'Code for Good Hackathon',
          organizationName: 'TechBridge NGO',
          hoursAwarded: 28,
          completedAt: '2025-10-12T15:00:00.000Z',
        },
        {
          title: 'Youth STEM Mentorship Drive',
          organizationName: 'EduFuture Foundation',
          hoursAwarded: 24,
          completedAt: '2025-09-05T16:30:00.000Z',
        },
      ],
      issuedAt: '2026-11-26T10:00:00.000Z',
    },
  },
  'TAMPERED-TEST-001': {
    isValid: false,
    status: 'TAMPERED_INVALID',
    transcript: {
      trackingId: 'TAMPERED-TEST-001',
      studentName: 'Unverified Record',
      universityName: 'Unknown Institution',
      registrationNumber: 'MODIFIED-000',
      department: 'Unknown',
      totalApprovedHours: 999,
      badges: [],
      verifiedEventsCount: 0,
      verifiedEvents: [],
      issuedAt: '2026-11-20T10:00:00.000Z',
    },
  },
};

/**
 * Extracts a transcript tracking ID from raw pasted text, QR verification URLs,
 * JSON QR payloads, or query strings.
 */
export function extractTrackingIdFromQrInput(rawInput = '') {
  const clean = String(rawInput || '').trim();
  if (!clean) {
    return { valid: false, trackingId: null, error: 'Please enter or scan a Tracking ID.' };
  }

  // Case 1: JSON object payload
  if (clean.startsWith('{') && clean.endsWith('}')) {
    try {
      const parsed = JSON.parse(clean);
      const candidate =
        parsed.trackingId ||
        parsed.tracking_id ||
        parsed.id ||
        parsed.url ||
        parsed.verificationUrl ||
        '';
      if (candidate && candidate !== clean) {
        return extractTrackingIdFromQrInput(String(candidate));
      }
    } catch {
      return { valid: false, trackingId: null, error: 'Malformed JSON in scanned QR payload.' };
    }
  }

  // Case 2: HTTP/HTTPS URL or path containing /verify/:trackingId or query param
  if (/^(https?:\/\/|\/)/i.test(clean) || clean.includes('/verify/')) {
    const pathMatch = clean.match(/\/(?:portfolio\/)?verify\/([^/?#\s]+)/i);
    if (pathMatch?.[1]) {
      const decoded = decodeURIComponent(pathMatch[1]).trim();
      if (decoded) {
        return { valid: true, trackingId: decoded, error: null };
      }
    }

    try {
      const urlObj = new URL(clean.startsWith('/') ? `https://voluntech.local${clean}` : clean);
      const paramId = urlObj.searchParams.get('trackingId') || urlObj.searchParams.get('id');
      if (paramId && paramId.trim()) {
        return { valid: true, trackingId: paramId.trim(), error: null };
      }
    } catch {
      // Fall through cleanly
    }

    return {
      valid: false,
      trackingId: null,
      error: 'QR URL does not contain a valid VolunTech transcript tracking ID.',
    };
  }

  // Case 3: Query fragment string (trackingId=...)
  const queryMatch = clean.match(/(?:trackingId|tracking_id|id)=([a-zA-Z0-9_-]+)/i);
  if (queryMatch?.[1]) {
    return { valid: true, trackingId: queryMatch[1], error: null };
  }

  // Case 4: Direct UUID or alphanumeric tracking code (e.g., VT-2026-000452)
  if (/^[a-zA-Z0-9_-]{6,80}$/.test(clean)) {
    return { valid: true, trackingId: clean, error: null };
  }

  return {
    valid: false,
    trackingId: null,
    error: 'Invalid Tracking ID format. Expected a UUID or VolunTech tracking reference.',
  };
}

/**
 * Normalizes backend or demo transcript verification responses into a view model.
 */
export function normalizeVerificationResponse(payload = {}, fallbackTrackingId = '') {
  const data = payload?.data || payload || {};
  const transcript = data.transcript || {};
  const isValid = Boolean(data.isValid);
  const status = String(
    data.status || (isValid ? 'AUTHENTIC_VERIFIED' : 'TAMPERED_INVALID')
  );

  const normalizedTranscript = {
    trackingId: transcript.trackingId || fallbackTrackingId || 'Unknown',
    studentName: transcript.studentName || 'Verified Volunteer',
    universityName: transcript.universityName || 'Higher Education Institution',
    registrationNumber: transcript.registrationNumber || 'N/A',
    department: transcript.department || 'General Studies',
    totalApprovedHours: Number(transcript.totalApprovedHours || 0),
    badges: Array.isArray(transcript.badges) ? transcript.badges : [],
    verifiedEvents: Array.isArray(transcript.verifiedEvents) ? transcript.verifiedEvents : [],
    verifiedEventsCount:
      typeof transcript.verifiedEventsCount === 'number'
        ? transcript.verifiedEventsCount
        : Array.isArray(transcript.verifiedEvents)
        ? transcript.verifiedEvents.length
        : 0,
    issuedAt: transcript.issuedAt || null,
  };

  if (isValid && status === 'AUTHENTIC_VERIFIED') {
    return {
      state: VERIFY_STATES.VERIFIED,
      isValid: true,
      statusLabel: 'AUTHENTIC_VERIFIED',
      title: 'Authentic VolunTech Credential Verified',
      subtitle:
        'HMAC-SHA256 cryptographic signature matches the official university ledger without tampering.',
      transcript: normalizedTranscript,
    };
  }

  return {
    state: VERIFY_STATES.TAMPERED,
    isValid: false,
    statusLabel: 'TAMPERED_INVALID',
    title: 'Warning: Cryptographic Signature Mismatch',
    subtitle:
      'This transcript failed HMAC-SHA256 integrity checks. Data may have been modified after issuance.',
    transcript: normalizedTranscript,
  };
}

/**
 * Maps backend errors cleanly into not_found vs generic verification error view states.
 */
export function formatVerificationError(err, trackingId = '') {
  const statusCode = err?.statusCode || err?.response?.status;
  const code = err?.code || err?.response?.data?.code;

  if (statusCode === 404 || code === 'TRANSCRIPT_NOT_FOUND') {
    return {
      state: VERIFY_STATES.NOT_FOUND,
      isValid: false,
      statusLabel: 'TRANSCRIPT_NOT_FOUND',
      title: 'No Matching Transcript Record Found',
      subtitle: `Tracking ID "${trackingId}" is not registered in the VolunTech public verification index.`,
      transcript: null,
    };
  }

  return {
    state: VERIFY_STATES.ERROR,
    isValid: false,
    statusLabel: 'VERIFICATION_UNAVAILABLE',
    title: 'Verification Lookup Interrupted',
    subtitle:
      err?.message ||
      'Unable to reach the verification service right now. Check connection and try again.',
    transcript: null,
  };
}
