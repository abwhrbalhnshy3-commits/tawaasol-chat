const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
  url: { type: String, required: true },
  name: { type: String, required: true },
  mime: { type: String, default: 'application/octet-stream' },
  size: { type: Number, default: 0 }
}, { _id: false });

const messageSchema = new mongoose.Schema({
  senderId: { type: String, required: true, index: true },
  receiverId: { type: String, required: true, index: true },
  content: { type: String, required: true },
  attachments: { type: [attachmentSchema], default: [] },
  timestamp: { type: Date, default: Date.now },
  isRead: { type: Boolean, default: false }
});

// index لتحسين استعلام المحادثات بين مستخدمين
messageSchema.index({ senderId: 1, receiverId: 1, timestamp: -1 });

module.exports = mongoose.model('Message', messageSchema);
