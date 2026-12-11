const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  notificationSound: { type: Boolean, default: true },
  messagePrivacy: { type: String, enum: ['everyone', 'contacts', 'nobody'], default: 'contacts' },
  readReceipts: { type: Boolean, default: true }
});

module.exports = mongoose.model('Settings', settingsSchema);
