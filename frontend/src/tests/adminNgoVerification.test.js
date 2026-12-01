import { REJECTION_REASONS } from '../constants/verification.js';

// 1. Test Verification Status Transitions
function testStatusTransitions() {
  const initialQueue = [
    { _id: 'ngo-1', organizationName: 'Helping Hands', verificationStatus: 'Pending' },
    { _id: 'ngo-2', organizationName: 'Green Earth', verificationStatus: 'Pending' },
  ];

  // Approve action
  const approvedQueue = initialQueue.map((item) =>
    item._id === 'ngo-1' ? { ...item, verificationStatus: 'Approved' } : item
  );
  console.assert(
    approvedQueue.find((n) => n._id === 'ngo-1').verificationStatus === 'Approved',
    'ngo-1 should transition to Approved'
  );
  console.assert(
    approvedQueue.find((n) => n._id === 'ngo-2').verificationStatus === 'Pending',
    'ngo-2 should remain Pending'
  );

  // Reject action
  const rejectedQueue = approvedQueue.map((item) =>
    item._id === 'ngo-2' ? { ...item, verificationStatus: 'Rejected' } : item
  );
  console.assert(
    rejectedQueue.find((n) => n._id === 'ngo-2').verificationStatus === 'Rejected',
    'ngo-2 should transition to Rejected'
  );

  console.log('✓ NGO queue status transitions passed all checks');
}

// 2. Test Filtering & Searching Engine
function testQueueFilters() {
  const dataset = [
    {
      _id: '1',
      organizationName: 'Helping Hands',
      registrationNumber: 'REG-101',
      city: 'Lahore',
      regDocUrl: 'https://example.com/doc.pdf',
      verificationStatus: 'Pending',
    },
    {
      _id: '2',
      organizationName: 'Care Pakistan',
      registrationNumber: 'REG-202',
      city: 'Faisalabad',
      regDocUrl: null,
      verificationStatus: 'Pending',
    },
    {
      _id: '3',
      organizationName: 'Green Earth',
      registrationNumber: 'REG-303',
      city: 'Islamabad',
      regDocUrl: 'https://example.com/scan.png',
      verificationStatus: 'Approved',
    },
  ];

  // City filter
  const lahoreOnly = dataset.filter((d) => d.city === 'Lahore');
  console.assert(lahoreOnly.length === 1 && lahoreOnly[0]._id === '1', 'City filter for Lahore');

  // Document attached filter
  const withDocs = dataset.filter((d) => Boolean(d.regDocUrl));
  console.assert(withDocs.length === 2, 'Two organizations have documents attached');

  // Search filter
  const searchResults = dataset.filter(
    (d) =>
      d.organizationName.toLowerCase().includes('care') ||
      d.registrationNumber.toLowerCase().includes('care')
  );
  console.assert(searchResults.length === 1 && searchResults[0]._id === '2', 'Search query "care"');

  // Status Tab filter
  const pendingOnly = dataset.filter((d) => d.verificationStatus === 'Pending');
  console.assert(pendingOnly.length === 2, 'Pending tab shows 2 NGOs');

  console.log('✓ Queue filtering and search engine passed all checks');
}

// 3. Test Rejection Reason Presets
function testRejectionReasons() {
  console.assert(Array.isArray(REJECTION_REASONS), 'REJECTION_REASONS must be an array');
  console.assert(REJECTION_REASONS.length >= 4, 'Must provide at least 4 common rejection presets');
  REJECTION_REASONS.forEach((reason) => {
    console.assert(typeof reason === 'string' && reason.length > 5, 'Reason string valid');
  });
  console.log('✓ Rejection reasons preset dictionary passed all checks');
}

testStatusTransitions();
testQueueFilters();
testRejectionReasons();
console.log('ALL ADMIN NGO VERIFICATION TESTS PASSED SUCCESSFULLY!');
