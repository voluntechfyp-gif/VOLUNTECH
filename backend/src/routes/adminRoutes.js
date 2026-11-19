const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const rbacMiddleware = require('../middleware/rbacMiddleware');
const { getPending, approve, reject } = require('../controllers/adminNgoController');
const { createSkillTag, updateSkillTag, deleteSkillTag } = require('../controllers/skillTagController');
const { getAdminStats } = require('../controllers/statsController');
const { suspendUser } = require('../controllers/authController');

const router = express.Router();

// All admin routes require SystemAdmin or UniversityAdmin
router.use(protect);
router.use(rbacMiddleware('UniversityAdmin', 'SystemAdmin'));

// ── NGO review ───────────────────────────────────────
router.get('/ngo/pending', getPending);
router.patch('/ngo/:id/approve', approve);
router.patch('/ngo/:id/reject', reject);

// ── Skill-tags taxonomy management ───────────────────
router.post('/skill-tags', createSkillTag);
router.patch('/skill-tags/:id', updateSkillTag);
router.delete('/skill-tags/:id', deleteSkillTag);

// ── Platform & University Analytics ──────────────────
router.get('/stats', getAdminStats);

// ── User Management & Governance ────────────────────
router.patch('/users/:id/suspend', suspendUser);

module.exports = router;
