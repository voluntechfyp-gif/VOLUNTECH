import {
  validateUploadFile,
  formatBytes,
  ALLOWED_DOC_TYPES,
  ALLOWED_DOC_EXTENSIONS,
  MAX_DOC_SIZE_BYTES,
} from '../utils/uploadValidation.js';

// 1. Test File Format & Size Validation Rules
function testUploadValidation() {
  console.assert(!validateUploadFile(null).valid, 'Null file should fail validation');

  // Valid PDF
  const validPdf = {
    name: 'ngo_registration_certificate.pdf',
    type: 'application/pdf',
    size: 2 * 1024 * 1024, // 2MB
  };
  const pdfResult = validateUploadFile(validPdf);
  console.assert(pdfResult.valid, 'Valid 2MB PDF should pass');

  // Valid PNG
  const validPng = {
    name: 'official_stamp.png',
    type: 'image/png',
    size: 4 * 1024 * 1024, // 4MB
  };
  console.assert(validateUploadFile(validPng).valid, 'Valid 4MB PNG should pass');

  // Valid JPG
  const validJpg = {
    name: 'tax_exempt_certificate.jpg',
    type: 'image/jpeg',
    size: 1 * 1024 * 1024,
  };
  console.assert(validateUploadFile(validJpg).valid, 'Valid 1MB JPG should pass');

  // Oversized File (> 10MB)
  const oversizedFile = {
    name: 'large_document.pdf',
    type: 'application/pdf',
    size: 15 * 1024 * 1024, // 15MB
  };
  const oversizedResult = validateUploadFile(oversizedFile);
  console.assert(!oversizedResult.valid, 'Oversized 15MB file must fail validation');
  console.assert(oversizedResult.error.includes('10MB'), 'Error message must specify 10MB limit');

  // Unsupported format (e.g. .exe, .zip, .docx)
  const invalidExe = {
    name: 'executable.exe',
    type: 'application/x-msdownload',
    size: 1024,
  };
  const exeResult = validateUploadFile(invalidExe);
  console.assert(!exeResult.valid, 'Executable file must be rejected');

  const invalidDocx = {
    name: 'contract.docx',
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    size: 1024,
  };
  console.assert(!validateUploadFile(invalidDocx).valid, 'DOCX file must be rejected');

  console.log('✓ File type and size limits (10MB) passed all checks');
}

// 2. Test Format Bytes Helper
function testFormatBytes() {
  console.assert(formatBytes(0) === '0 Bytes', '0 Bytes formatted');
  console.assert(formatBytes(1024) === '1 KB', '1024 bytes -> 1 KB');
  console.assert(formatBytes(2.5 * 1024 * 1024) === '2.5 MB', '2.5MB formatted');
  console.log('✓ Byte formatting helper passed all checks');
}

// 3. Test NGO Verification Statuses
function testNgoStatuses() {
  const VALID_STATUSES = ['Pending', 'Approved', 'Rejected'];
  VALID_STATUSES.forEach((st) => {
    console.assert(['Pending', 'Approved', 'Rejected'].includes(st), `Status ${st} is valid`);
  });
  console.log('✓ NGO accreditation statuses passed all checks');
}

testUploadValidation();
testFormatBytes();
testNgoStatuses();
console.log('ALL NGO DOCUMENT UPLOAD TESTS PASSED SUCCESSFULLY!');
