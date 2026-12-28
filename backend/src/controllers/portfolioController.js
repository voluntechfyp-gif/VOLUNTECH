const Transcript = require('../models/Transcript');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const AppError = require('../utils/AppError');
const {
  generateStudentTranscript,
  verifyTranscriptSignature,
} = require('../services/pdfService');

/**
 * @route   GET /api/v1/portfolio/transcript/download
 * @desc    Generate and stream signed PDF volunteering transcript
 * @access  Private (Student only)
 */
const downloadTranscript = asyncHandler(async (req, res) => {
  const studentUserId = req.user.id;

  const { doc, transcriptRecord } = await generateStudentTranscript(studentUserId);

  const pdfBuffer = await new Promise((resolve, reject) => {
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });

  const safeFilename = `VolunTech-Transcript-${(transcriptRecord.registrationNumber || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Length', pdfBuffer.length);
  res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
  res.setHeader('X-Transcript-Tracking-Id', transcriptRecord.trackingId);

  return res.status(200).send(pdfBuffer);
});

/**
 * @route   GET /api/v1/portfolio/verify/:trackingId
 * @desc    Public verification endpoint to authenticate a volunteer transcript
 * @access  Public
 */
const verifyTranscript = asyncHandler(async (req, res) => {
  const { trackingId } = req.params;

  if (!trackingId) {
    throw new AppError('Tracking ID is required for verification.', 400, 'VALIDATION_ERROR');
  }

  const transcript = await Transcript.findOne({ trackingId }).lean();
  if (!transcript) {
    throw new AppError('Transcript not found. This credential may be invalid or forged.', 404, 'TRANSCRIPT_NOT_FOUND');
  }

  // Verify HMAC digital signature integrity
  const isSignatureValid = verifyTranscriptSignature(
    transcript.trackingId,
    transcript.studentId.toString(),
    transcript.totalApprovedHours,
    transcript.registrationNumber,
    transcript.hmacSignature
  );

  return sendSuccess(
    res,
    {
      isValid: isSignatureValid,
      status: isSignatureValid ? 'AUTHENTIC_VERIFIED' : 'TAMPERED_INVALID',
      transcript: {
        trackingId: transcript.trackingId,
        studentName: transcript.studentName,
        universityName: transcript.universityName,
        registrationNumber: transcript.registrationNumber,
        department: transcript.department,
        totalApprovedHours: transcript.totalApprovedHours,
        badges: transcript.badges,
        verifiedEventsCount: transcript.verifiedEvents?.length || 0,
        verifiedEvents: transcript.verifiedEvents,
        issuedAt: transcript.issuedAt,
      },
    },
    isSignatureValid
      ? 'Official transcript successfully verified and authentic.'
      : 'Warning: Transcript signature verification failed.'
  );
});

module.exports = {
  downloadTranscript,
  verifyTranscript,
};
