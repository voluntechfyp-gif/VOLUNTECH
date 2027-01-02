const bcrypt = require('bcrypt');
const User = require('../models/User');
const UniversityAdminProfile = require('../models/UniversityAdminProfile');
const logger = require('./logger');

const UCP_UNI_ADMIN_EMAIL = 'uniadmin@ucp.edu.pk';
const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10);

let ensurePromise = null;

/**
 * Idempotently provisions the default UCP UniversityAdmin account so UCP
 * students' attendance records are always visible in the UCP University Portal.
 */
async function ensureDefaultUcpAdmin() {
  if (ensurePromise) return ensurePromise;

  ensurePromise = (async () => {
    try {
      const existing = await User.findOne({ email: UCP_UNI_ADMIN_EMAIL }).select('_id');
      if (existing) {
        const existingProfile = await UniversityAdminProfile.findOne({ userId: existing._id }).select('_id');
        if (!existingProfile) {
          await UniversityAdminProfile.create({
            userId: existing._id,
            universityName: 'University of Central Punjab (UCP)',
            department: 'Office of Student Affairs',
            designation: 'Director Student Affairs',
            contactEmail: UCP_UNI_ADMIN_EMAIL,
            city: 'Lahore',
            canBatchApprove: true,
            canExportReports: true,
            canResolveDisputes: true,
          });
        }
        return existing;
      }

      const password = process.env.SEED_UNI_ADMIN_PASSWORD || 'UniAdminPassword123!';
      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const user = await User.create({
        name: 'UCP Student Affairs',
        email: UCP_UNI_ADMIN_EMAIL,
        passwordHash,
        role: 'UniversityAdmin',
        isActive: true,
      });

      await UniversityAdminProfile.create({
        userId: user._id,
        universityName: 'University of Central Punjab (UCP)',
        department: 'Office of Student Affairs',
        designation: 'Director Student Affairs',
        contactEmail: UCP_UNI_ADMIN_EMAIL,
        city: 'Lahore',
        canBatchApprove: true,
        canExportReports: true,
        canResolveDisputes: true,
      });

      logger.info(`[✓] Provisioned default UCP UniversityAdmin: ${UCP_UNI_ADMIN_EMAIL}`);
      return user;
    } catch (err) {
      ensurePromise = null;
      logger.warn(`Unable to verify/provision default UCP UniversityAdmin: ${err.message}`);
      return null;
    }
  })();

  return ensurePromise;
}

module.exports = {
  UCP_UNI_ADMIN_EMAIL,
  ensureDefaultUcpAdmin,
};
