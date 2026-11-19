const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const { uploadFile } = require('../utils/fileUpload');
const NGOProfile = require('../models/NGOProfile');
const { logAction } = require('../services/auditLogger');
const { getNgoDashboardStats } = require('../controllers/statsController');

const router = express.Router();

// Enforce NGO authentication & authorization
router.use(protect);
router.use(rbacMiddleware('NGO'));

/**
 * @route   GET /api/v1/ngo/dashboard/stats
 * @desc    Get dashboard metrics for authenticated NGO
 * @access  Private (NGO)
 */
router.get('/dashboard/stats', getNgoDashboardStats);

/**
 * @route   POST /api/v1/ngo/upload-doc
 * @desc    Upload official registration document for NGO
 * @access  Private (NGO)
 */
router.post(
  '/upload-doc',
  uploadFile('document'),
  async (req, res, next) => {
    try {
      if (!req.fileUrl) {
        return res.status(400).json({ message: 'No file uploaded' });
      }
      const ngo = await NGOProfile.findOneAndUpdate(
        { userId: req.user.id },
        { regDocUrl: req.fileUrl },
        { new: true }
      );
      await logAction(
        {
          userId: req.user.id,
          action: 'NGO_DOC_UPLOADED',
          collection: 'NGOProfile',
          documentId: ngo._id,
          before: {},
          after: { regDocUrl: req.fileUrl },
        },
        req
      );
      return res.json({ message: 'Document uploaded', ngo });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
