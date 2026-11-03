const express = require('express');
const {
  validateUser,
  validateStudentProfile,
  validateNGOProfile,
  validateUniversityAdminProfile,
} = require('../controllers/modelTestController');

const router = express.Router();

/**
 * Dev-only test endpoints for Postman schema validation
 */
router.post('/validate-user', validateUser);
router.post('/validate-student', validateStudentProfile);
router.post('/validate-ngo', validateNGOProfile);
router.post('/validate-uni-admin', validateUniversityAdminProfile);

module.exports = router;

