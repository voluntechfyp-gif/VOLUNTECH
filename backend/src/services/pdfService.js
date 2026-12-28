const PDFDocument = require('pdfkit');
// Static references ensure serverless bundlers (e.g. Vercel NFT) trace PDFKit's standard font modules
try {
  require('../../node_modules/pdfkit/js/standard-fonts/Helvetica.cjs');
  require('../../node_modules/pdfkit/js/standard-fonts/HelveticaBold.cjs');
} catch {
  // Ignore if hoisted differently; vercel.json includeFiles also bundles standard-fonts
}
const crypto = require('crypto');
const uuidv4 = () => crypto.randomUUID();
const StudentProfile = require('../models/StudentProfile');
const AttendanceLog = require('../models/AttendanceLog');
const Transcript = require('../models/Transcript');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const SIGNING_SECRET = process.env.JWT_SECRET || 'voluntech_transcript_hmac_secret_2026';

/**
 * Computes a tamper-proof HMAC-SHA256 signature for transcript data.
 */
function generateTranscriptSignature(trackingId, studentId, hours, regNumber) {
  const payload = `${trackingId}:${studentId}:${hours}:${regNumber}`;
  return crypto.createHmac('sha256', SIGNING_SECRET).update(payload).digest('hex');
}

/**
 * Verifies a transcript's HMAC-SHA256 signature.
 */
function verifyTranscriptSignature(trackingId, studentId, hours, regNumber, signature) {
  const expected = generateTranscriptSignature(trackingId, studentId, hours, regNumber);
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
}

/**
 * Generates an official signed PDF volunteer transcript for a student.
 * Returns a readable PDF stream and persists the issued Transcript record.
 *
 * @param {string} studentUserId
 * @returns {Promise<{ doc: PDFDocument, transcriptRecord: Object }>}
 */
async function generateStudentTranscript(studentUserId) {
  const user = await User.findById(studentUserId);
  if (!user) throw new AppError('Student user account not found.', 404, 'NOT_FOUND');

  const profile = await StudentProfile.findOne({ userId: studentUserId });
  if (!profile) throw new AppError('Student profile not found.', 404, 'NOT_FOUND');

  // Fetch all approved attendance records with event and NGO details
  const approvedAttendance = await AttendanceLog.find({
    studentId: studentUserId,
    approvalStatus: 'Approved',
  })
    .populate({
      path: 'eventId',
      select: 'title ngoProfileId startDate endDate',
      populate: {
        path: 'ngoProfileId',
        select: 'organizationName',
      },
    })
    .sort({ checkOutAt: -1 });

  const verifiedEvents = approvedAttendance.map((log) => ({
    eventId: log.eventId?._id,
    title: log.eventId?.title || 'Community Volunteer Event',
    organizationName: log.eventId?.ngoProfileId?.organizationName || 'Verified Partner NGO',
    hoursAwarded: log.verifiedHours || 0,
    completedAt: log.checkOutAt || log.createdAt,
  }));

  const totalHours = profile.totalApprovedHours || 0;
  const trackingId = uuidv4();
  const hmacSignature = generateTranscriptSignature(
    trackingId,
    studentUserId.toString(),
    totalHours,
    profile.registrationNumber
  );

  // Persist transcript record in database for instant public verification
  const transcriptRecord = await Transcript.create({
    trackingId,
    studentId: studentUserId,
    studentProfileId: profile._id,
    studentName: user.name,
    universityName: profile.universityName,
    registrationNumber: profile.registrationNumber,
    department: profile.department,
    totalApprovedHours: totalHours,
    badges: profile.badges || [],
    verifiedEvents,
    hmacSignature,
    issuedAt: new Date(),
  });

  // ── Build PDF Document with PDFKit ──
  const doc = new PDFDocument({ size: 'A4', margin: 45 });

  // 1. Header Banner
  doc.rect(45, 45, 505, 75).fill('#1A365D');
  doc.fillColor('#FFFFFF').fontSize(20).text('VOLUNTECH', 60, 60, { characterSpacing: 1.5 });
  doc.fontSize(11).text('OFFICIAL VERIFIED VOLUNTEER SERVICE TRANSCRIPT', 60, 85);
  doc.fontSize(9).text('Nationwide University Community Service Registry', 60, 100);

  // 2. Student & Academic Information Box
  doc.rect(45, 135, 505, 95).fill('#F7FAFC').stroke('#CBD5E0');
  doc.fillColor('#2D3748').fontSize(10);

  doc.font('Helvetica-Bold').text('Student Name:', 60, 150);
  doc.font('Helvetica').text(user.name, 160, 150);

  doc.font('Helvetica-Bold').text('Roll / Reg No:', 320, 150);
  doc.font('Helvetica').text(profile.registrationNumber, 410, 150);

  doc.font('Helvetica-Bold').text('University:', 60, 172);
  doc.font('Helvetica').text(profile.universityName, 160, 172);

  doc.font('Helvetica-Bold').text('Department:', 320, 172);
  doc.font('Helvetica').text(profile.department, 410, 172);

  doc.font('Helvetica-Bold').text('Total Approved Hours:', 60, 194);
  doc.font('Helvetica-Bold').fillColor('#2B6CB0').text(`${totalHours} Hours`, 185, 194);

  // 3. Badges Section
  doc.fillColor('#2D3748').font('Helvetica-Bold').fontSize(12).text('Milestone Honors & Badges Awarded', 45, 245);
  doc.rect(45, 262, 505, 36).fill('#EDF2F7').stroke('#CBD5E0');

  const badgesList = (profile.badges && profile.badges.length > 0)
    ? profile.badges.map((b) => `${b.name} (${b.hoursThreshold}h)`).join('  |  ')
    : 'No milestone badges unlocked yet (Milestones: Bronze 50h, Silver 100h, Gold 200h)';

  doc.fillColor('#2C5282').font('Helvetica').fontSize(10).text(badgesList, 60, 275);

  // 4. Completed Volunteering Engagements Table
  doc.fillColor('#2D3748').font('Helvetica-Bold').fontSize(12).text('Verified Volunteering Engagements', 45, 315);

  // Table Header
  doc.rect(45, 335, 505, 22).fill('#2B6CB0');
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9);
  doc.text('Event Title', 55, 342);
  doc.text('Partner Organization', 220, 342);
  doc.text('Hours', 390, 342);
  doc.text('Completed Date', 450, 342);

  // Table Rows
  let y = 365;
  doc.font('Helvetica').fontSize(8).fillColor('#2D3748');

  if (verifiedEvents.length === 0) {
    doc.text('No approved volunteering events on record.', 55, y);
    y += 20;
  } else {
    for (const ev of verifiedEvents.slice(0, 12)) { // Cap to fit page neatly
      const formattedDate = ev.completedAt ? new Date(ev.completedAt).toISOString().split('T')[0] : 'N/A';
      doc.text(ev.title.substring(0, 32), 55, y);
      doc.text(ev.organizationName.substring(0, 28), 220, y);
      doc.text(`${ev.hoursAwarded} hrs`, 390, y);
      doc.text(formattedDate, 450, y);

      // Light separator line
      doc.moveTo(45, y + 14).lineTo(550, y + 14).strokeColor('#E2E8F0').stroke();
      y += 22;
    }
  }

  // 5. Verification Footer & Cryptographic Signature
  const footerY = 680;
  doc.rect(45, footerY, 505, 75).fill('#F7FAFC').stroke('#CBD5E0');
  doc.fillColor('#4A5568').font('Helvetica-Bold').fontSize(8);
  doc.text('PUBLIC VERIFICATION & TAMPER PROOF INTEGRITY', 60, footerY + 10);

  doc.font('Helvetica').fontSize(7.5);
  doc.text(`Tracking ID: ${trackingId}`, 60, footerY + 24);
  doc.text(`HMAC-SHA256 Signature: ${hmacSignature}`, 60, footerY + 36);
  doc.text(`Verification URL: ${process.env.CLIENT_URL || 'http://localhost:3000'}/portfolio/verify/${trackingId}`, 60, footerY + 48);
  doc.text(`Issue Date: ${new Date().toUTCString()} | VolunTech Certification Engine`, 60, footerY + 60);

  return { doc, transcriptRecord };
}

module.exports = {
  generateTranscriptSignature,
  verifyTranscriptSignature,
  generateStudentTranscript,
};
