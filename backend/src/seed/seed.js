require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('../config/db');
const logger = require('../utils/logger');
const { User, UniversityAdminProfile } = require('../models');

const BCRYPT_ROUNDS = 12;

/**
 * Database Seeding Script
 * Seeds initial SystemAdmin and UniversityAdmin accounts.
 * Safe to execute multiple times (idempotent / skips existing records).
 */
const seedDatabase = async () => {
  try {
    logger.info('Starting database seeding...');
    await connectDB();

    // 1. Credentials from environment variables with fallbacks
    const systemAdminEmail = (
      process.env.SEED_SYSTEM_ADMIN_EMAIL || 'admin@voluntech.org'
    ).toLowerCase().trim();
    const systemAdminPassword =
      process.env.SEED_SYSTEM_ADMIN_PASSWORD || 'AdminPassword123!';

    const uniAdminEmail = (
      process.env.SEED_UNI_ADMIN_EMAIL || 'uniadmin@nust.edu.pk'
    ).toLowerCase().trim();
    const uniAdminPassword =
      process.env.SEED_UNI_ADMIN_PASSWORD || 'UniAdminPassword123!';

    // 2. Seed SystemAdmin
    const existingSystemAdmin = await User.findOne({ email: systemAdminEmail });
    if (existingSystemAdmin) {
      logger.info(
        `SystemAdmin already exists with email: ${systemAdminEmail}. Skipping creation.`
      );
    } else {
      const passwordHash = await bcrypt.hash(systemAdminPassword, BCRYPT_ROUNDS);
      const systemAdmin = await User.create({
        name: 'System Administrator',
        email: systemAdminEmail,
        passwordHash,
        role: 'SystemAdmin',
        isActive: true,
        isSuspended: false,
      });
      logger.info(
        `SystemAdmin created successfully: ${systemAdmin.email} (Role: ${systemAdmin.role})`
      );
    }

    // 3. Seed UniversityAdmin and Matching Profile
    const existingUniAdmin = await User.findOne({ email: uniAdminEmail });
    if (existingUniAdmin) {
      logger.info(
        `UniversityAdmin already exists with email: ${uniAdminEmail}. Skipping creation.`
      );
    } else {
      const passwordHash = await bcrypt.hash(uniAdminPassword, BCRYPT_ROUNDS);
      const uniAdminUser = await User.create({
        name: 'Prof. Tariq Mahmood',
        email: uniAdminEmail,
        passwordHash,
        role: 'UniversityAdmin',
        isActive: true,
        isSuspended: false,
      });

      // Create matching UniversityAdminProfile
      const uniProfile = await UniversityAdminProfile.create({
        userId: uniAdminUser._id,
        universityName: 'National University of Sciences and Technology (NUST)',
        department: 'Community Engagement Office',
        designation: 'Director of Student Affairs',
        contactEmail: uniAdminEmail,
        city: 'Islamabad',
        canBatchApprove: true,
        canExportReports: true,
        canResolveDisputes: true,
      });

      logger.info(
        `UniversityAdmin and Profile created successfully: ${uniAdminUser.email} (Uni: ${uniProfile.universityName})`
      );
    }

    logger.info('Database seeding completed successfully! ✨');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    logger.error(`Database seeding failed: ${error.message}`);
    if (error.stack) logger.error(error.stack);
    await mongoose.connection.close();
    process.exit(1);
  }
};

// Execute seed function
seedDatabase();

