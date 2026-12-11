const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  ownerId: { type: String, required: true, index: true },
  contactId: { type: String, required: true, index: true },
  createdAt: { type: Date, default: Date.now }
});

contactSchema.index({ ownerId: 1, contactId: 1 }, { unique: true });

module.exports = mongoose.model('Contact', contactSchema);
