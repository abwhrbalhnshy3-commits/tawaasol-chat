const mongoose = require('mongoose');

const { Schema, model } = mongoose;

const userSchema = new Schema({
  phone: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  passwordHash: { type: String, required: true },
  about: { type: String, default: 'مرحباً! أستخدم تواصل.' },
  avatar: { type: String, default: '' },
  settings: {
    showLastSeen: { type: Boolean, default: true },
    readReceipts: { type: Boolean, default: true },
    profilePhotoVisible: { type: Boolean, default: true },
  },
  lastSeen: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
});

const chatSchema = new Schema({
  type: { type: String, enum: ['direct', 'group'], required: true },
  name: { type: String, default: '' },
  avatar: { type: String, default: '' },
  members: [{ type: Schema.Types.ObjectId, ref: 'User', index: true }],
  admins: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  lastMessageAt: { type: Date, default: Date.now },
  pinnedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  mutedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  archivedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now },
});

const messageSchema = new Schema({
  chatId: { type: Schema.Types.ObjectId, ref: 'Chat', required: true, index: true },
  senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: { type: String, default: '' },
  type: { type: String, enum: ['text', 'image', 'audio', 'video', 'system'], default: 'text' },
  text: { type: String, default: '' },
  mediaUrl: { type: String, default: '' },
  duration: { type: Number, default: 0 },
  replyTo: {
    id: String,
    name: String,
    text: String,
    type: String,
  },
  reactions: [{ userId: { type: Schema.Types.ObjectId, ref: 'User' }, emoji: String }],
  readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  deletedFor: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  deletedForEveryone: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

messageSchema.index({ chatId: 1, createdAt: -1 });

const statusSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  text: { type: String, required: true },
  bg: { type: String, default: 'sunset' },
  views: [{ userId: { type: Schema.Types.ObjectId, ref: 'User' }, at: { type: Date, default: Date.now } }],
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

const callSchema = new Schema({
  callerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  calleeId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['audio', 'video'], default: 'audio' },
  status: { type: String, enum: ['answered', 'missed', 'declined'], default: 'missed' },
  duration: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

module.exports = {
  User: model('User', userSchema),
  Chat: model('Chat', chatSchema),
  Message: model('Message', messageSchema),
  Status: model('Status', statusSchema),
  CallLog: model('CallLog', callSchema),
};
