const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const otpSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  otpHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  used: { type: Boolean, default: false },
}, { timestamps: true });

// Helper to compare plain OTP with stored hash
otpSchema.methods.verify = async function (plainOtp) {
  const match = await bcrypt.compare(plainOtp, this.otpHash);
  return match && !this.used && this.expiresAt > new Date();
};

module.exports = mongoose.model('Otp', otpSchema);

