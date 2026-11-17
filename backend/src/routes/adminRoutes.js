const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const { getPending, approve, reject } = require('../controllers/adminNgoController');

const router = express.Router();

// All admin routes require SystemAdmin or UniversityAdmin
router.use(protect);
router.use(rbacMiddleware('UniversityAdmin', 'SystemAdmin'));

router.get('/ngo/pending', getPending);
router.patch('/ngo/:id/approve', approve);
router.patch('/ngo/:id/reject', reject);

module.exports = router;

