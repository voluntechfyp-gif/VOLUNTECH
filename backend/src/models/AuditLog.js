const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true }, // e.g., 'USER_CREATED', 'LOGIN_SUCCESS'
  targetCollection: { type: String, required: true }, // collection name affected
  documentId: { type: mongoose.Schema.Types.ObjectId }, // id of affected document
  before: { type: mongoose.Schema.Types.Mixed }, // snapshot before change
  after: { type: mongoose.Schema.Types.Mixed }, // snapshot after change
  ip: { type: String },
  userAgent: { type: String },
}, { timestamps: true });

// Make all fields immutable after creation
auditLogSchema.pre('save', function () {
  if (!this.isNew) {
    // Prevent updates
    throw new Error('AuditLog entries are immutable');
  }
});

module.exports = mongoose.model('AuditLog', auditLogSchema);

