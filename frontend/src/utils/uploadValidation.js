/**
 * Validation constants and utility functions for NGO document upload
 */
export const ALLOWED_DOC_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
];

export const ALLOWED_DOC_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];

export const MAX_DOC_SIZE_BYTES = 10 * 1024 * 1024; // 10MB matching backend fileUpload.js

/**
 * Validates a file against allowed MIME types, extensions, and size limits
 */
export const validateUploadFile = (file) => {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  // File size validation
  if (file.size > MAX_DOC_SIZE_BYTES) {
    const sizeInMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File is too large (${sizeInMb}MB). Maximum allowed file size is 10MB.`,
    };
  }

  // Extension check as secondary safety
  const fileName = file.name || '';
  const ext = fileName.slice(fileName.lastIndexOf('.')).toLowerCase();
  const validExt = ALLOWED_DOC_EXTENSIONS.includes(ext);

  // MIME type check
  const validType = ALLOWED_DOC_TYPES.includes(file.type);

  if (!validType && !validExt) {
    return {
      valid: false,
      error: 'Invalid file format. Please upload an official document in PDF, PNG, or JPG format.',
    };
  }

  return { valid: true, error: null };
};

/**
 * Format bytes to readable human string
 */
export const formatBytes = (bytes, decimals = 1) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};
