const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');

/**
 * Logs an immutable audit record.
 * @param {Object} params - Parameters for the log entry.
 * @param {string} params.userId - ID of the user performing the action.
 * @param {string} params.action - Action identifier.
 * @param {string} params.collection - Collection name impacted.
 * @param {string} [params.documentId] - ID of the affected document.
 * @param {Object} [params.before] - Snapshot before change.
 * @param {Object} [params.after] - Snapshot after change.
 * @param {Object} [req] - Express request (optional) for IP and user‑agent.
 */
async function logAction({ userId, action, collection, documentId, before, after }, req) {
  try {
    const entry = new AuditLog({
      userId,
      action,
      targetCollection: collection,
      documentId,
      before,
      after,
      ip: req?.ip,
      userAgent: req?.get('user-agent'),
    });
    await entry.save();
    logger.info(`Audit log saved: ${action}`);
  } catch (err) {
    // Never throw – audit failures should not break the main flow.
    logger.error('Failed to write audit log:', err);
  }
}

module.exports = { logAction };

