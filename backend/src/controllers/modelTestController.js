const mongoose = require('mongoose');
const {
  User,
  StudentProfile,
  NGOProfile,
  UniversityAdminProfile,
} = require('../models');
const { sendSuccess } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Controller to validate User schema in Postman
 */
const validateUser = asyncHandler(async (req, res, next) => {
  const user = new User(req.body);
  await user.validate();
  return sendSuccess(res, user.toJSON(), 'User schema validation passed successfully', 200);
});

/**
 * Controller to validate StudentProfile schema in Postman
 */
const validateStudentProfile = asyncHandler(async (req, res, next) => {
  // If no userId provided, generate a mockup ObjectId for schema validation
  const data = { ...req.body };
  if (!data.userId) {
    data.userId = new mongoose.Types.ObjectId();
  }
  const student = new StudentProfile(data);
  await student.validate();
  return sendSuccess(res, student.toJSON(), 'StudentProfile schema validation passed successfully', 200);
});

/**
 * Controller to validate NGOProfile schema in Postman
 */
const validateNGOProfile = asyncHandler(async (req, res, next) => {
  const data = { ...req.body };
  if (!data.userId) {
    data.userId = new mongoose.Types.ObjectId();
  }
  const ngo = new NGOProfile(data);
  await ngo.validate();
  return sendSuccess(res, ngo.toJSON(), 'NGOProfile schema validation passed successfully', 200);
});

/**
 * Controller to validate UniversityAdminProfile schema in Postman
 */
const validateUniversityAdminProfile = asyncHandler(async (req, res, next) => {
  const data = { ...req.body };
  if (!data.userId) {
    data.userId = new mongoose.Types.ObjectId();
  }
  const admin = new UniversityAdminProfile(data);
  await admin.validate();
  return sendSuccess(res, admin.toJSON(), 'UniversityAdminProfile schema validation passed successfully', 200);
});

module.exports = {
  validateUser,
  validateStudentProfile,
  validateNGOProfile,
  validateUniversityAdminProfile,
};

