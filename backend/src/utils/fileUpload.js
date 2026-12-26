const path = require('path');
const fs = require('fs');
const os = require('os');
const multer = require('multer');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const crypto = require('crypto');
const logger = require('./logger');

// Determine storage type from env
const storageType = process.env.MULTER_STORAGE || 'local';

// Local storage configuration (use os.tmpdir() on read-only serverless filesystems such as Vercel)
const defaultUploadPath = process.env.VERCEL ? path.join(os.tmpdir(), 'uploads') : 'uploads';
const localUploadPath = process.env.LOCAL_UPLOAD_PATH || defaultUploadPath;
if (storageType === 'local' && !fs.existsSync(localUploadPath)) {
  try {
    fs.mkdirSync(localUploadPath, { recursive: true });
  } catch (err) {
    logger.warn(`Unable to pre-create upload directory (${localUploadPath}): ${err.message}`);
  }
}
const localStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, localUploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

// S3 storage configuration
let s3Client;
if (storageType === 's3') {
  s3Client = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });
}

function uploadFile(fieldName, allowedMimeTypes = ['image/jpeg', 'image/png', 'application/pdf']) {
  const multerConfig = multer({
    storage: storageType === 'local' ? localStorage : multer.memoryStorage(),
    fileFilter: (req, file, cb) => {
      if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Unsupported file type'), false);
      }
    },
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit
  }).single(fieldName);

  return async (req, res, next) => {
    multerConfig(req, res, async (err) => {
      if (err) {
        logger.error('File upload error:', err);
        return next(err);
      }
      if (!req.file) {
        return next(); // No file uploaded – continue without modification
      }
      try {
        let fileUrl;
        if (storageType === 'local') {
          fileUrl = `${req.protocol}://${req.get('host')}/${localUploadPath}/${req.file.filename}`;
        } else {
          // Upload to S3
          const bucket = process.env.AWS_S3_BUCKET;
          const key = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(req.file.originalname)}`;
          const command = new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: req.file.buffer,
            ContentType: req.file.mimetype,
            ACL: 'public-read',
          });
          await s3Client.send(command);
          fileUrl = `https://${bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
        }
        // Attach URL to request for downstream handlers
        req.fileUrl = fileUrl;
        next();
      } catch (uploadErr) {
        logger.error('S3 upload error:', uploadErr);
        next(uploadErr);
      }
    });
  };
}

module.exports = { uploadFile };

