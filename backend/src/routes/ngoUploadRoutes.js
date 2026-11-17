const path = require('path');
const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/rbacMiddleware');
const { uploadFile } = require('../utils/fileUpload');
const NGOProfile = require('../models/NGOProfile');
const { logAction } = require('../services/auditLogger');

const router = express.Router();

// Upload registration document for NGO (protected, role NGO)
router.post(
  '/ngo/upload-doc',
  protect,
  authorize('NGO'),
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
      res.json({ message: 'Document uploaded', ngo });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;

