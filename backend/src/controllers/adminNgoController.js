const NGOProfile = require('../models/NGOProfile');
const { logAction } = require('../services/auditLogger');
const { sendEmail } = require('../utils/emailHelper');
const asyncHandler = require('../utils/asyncHandler');

// Get pending NGOs
const getPending = asyncHandler(async (req, res) => {
  const pending = await NGOProfile.find({ verificationStatus: 'Pending' });
  res.json({ pending });
});

// Approve NGO
const approve = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const ngo = await NGOProfile.findByIdAndUpdate(
    id,
    { verificationStatus: 'Approved' },
    { new: true }
  );
  if (!ngo) return res.status(404).json({ message: 'NGO not found' });

  // Send email notification
  if (process.env.SENDGRID_API_KEY) {
    await sendEmail({
      to: ngo.contactEmail,
      subject: 'NGO Registration Approved',
      html: `<p>Dear ${ngo.organizationName},<br/>Your registration has been approved.</p>`,
    });
  }

  await logAction(
    {
      userId: req.user.id,
      action: 'NGO_APPROVED',
      collection: 'NGOProfile',
      documentId: ngo._id,
      before: { verificationStatus: 'Pending' },
      after: { verificationStatus: 'Approved' },
    },
    req
  );

  res.json({ message: 'NGO approved', ngo });
});

// Reject NGO
const reject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const ngo = await NGOProfile.findByIdAndUpdate(
    id,
    { verificationStatus: 'Rejected' },
    { new: true }
  );
  if (!ngo) return res.status(404).json({ message: 'NGO not found' });

  if (process.env.SENDGRID_API_KEY) {
    await sendEmail({
      to: ngo.contactEmail,
      subject: 'NGO Registration Rejected',
      html: `<p>Dear ${ngo.organizationName},<br/>We regret to inform you that your registration has been rejected.</p>`,
    });
  }

  await logAction(
    {
      userId: req.user.id,
      action: 'NGO_REJECTED',
      collection: 'NGOProfile',
      documentId: ngo._id,
      before: { verificationStatus: 'Pending' },
      after: { verificationStatus: 'Rejected' },
    },
    req
  );

  res.json({ message: 'NGO rejected', ngo });
});

module.exports = { getPending, approve, reject };

