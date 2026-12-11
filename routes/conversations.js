const router = require('express').Router();
const Contact = require('../models/Contact');
const Message = require('../models/Message');
const Settings = require('../models/Settings');
const User = require('../models/User');
const { getIO } = require('../lib/realtime');

function nameOf(user, fallback) {
  return (user && user.displayName) || fallback;
}

// GET /api/conversations — ongoing chats, newest first
router.get('/conversations', async (req, res) => {
  try {
    const me = req.user.userId;
    const messages = await Message.find({ $or: [{ senderId: me }, { receiverId: me }] })
      .sort({ timestamp: -1 })
      .limit(500)
      .lean();

    const latest = new Map();
    for (const m of messages) {
      const other = m.senderId === me ? m.receiverId : m.senderId;
      if (!latest.has(other)) latest.set(other, m);
    }

    const ids = [...latest.keys()];
    const users = await User.find({ userId: { $in: ids } }).lean();
    const byId = new Map(users.map(u => [u.userId, u]));

    const rows = await Promise.all(ids.map(async (other) => {
      const last = latest.get(other);
      const unread = await Message.countDocuments({ senderId: other, receiverId: me, isRead: false });
      return {
        userId: other,
        displayName: nameOf(byId.get(other), other),
        status: (byId.get(other) && byId.get(other).status) || '',
        lastMessage: last.attachments && last.attachments.length ? `${last.content || 'Attachment'}` : last.content,
        lastMessageAt: last.timestamp,
        unread
      };
    }));

    rows.sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
    res.json(rows);
  } catch (err) {
    console.error('conversations.list error', err);
    res.status(500).json({ error: 'server error' });
  }
});

// GET /api/conversations/:userId/messages — full thread
router.get('/conversations/:userId/messages', async (req, res) => {
  try {
    const me = req.user.userId;
    const other = req.params.userId;
    const messages = await Message.find({
      $or: [
        { senderId: me, receiverId: other },
        { senderId: other, receiverId: me }
      ]
    }).sort({ timestamp: 1 }).limit(300).lean();
    res.json(messages);
  } catch (err) {
    console.error('conversations.messages error', err);
    res.status(500).json({ error: 'server error' });
  }
});

// POST /api/conversations/:userId/messages { content, attachments }
router.post('/conversations/:userId/messages', async (req, res) => {
  try {
    const me = req.user.userId;
    const other = req.params.userId;
    if (other === me) return res.status(400).json({ error: 'You cannot message yourself' });

    const content = String((req.body || {}).content || '').trim().slice(0, 4000);
    const attachments = Array.isArray((req.body || {}).attachments) ? req.body.attachments.slice(0, 5) : [];
    if (!content && attachments.length === 0) return res.status(400).json({ error: 'Message is empty' });

    const receiver = await User.findOne({ userId: other }).lean();
    if (!receiver) return res.status(404).json({ error: 'No user with that ID' });

    // Respect the receiver's message privacy preference.
    const settings = await Settings.findOne({ userId: other }).lean();
    const privacy = (settings && settings.messagePrivacy) || 'contacts';
    if (privacy === 'nobody') {
      return res.status(403).json({ error: 'This person is not accepting messages right now' });
    }
    if (privacy === 'contacts') {
      const known = await Contact.countDocuments({ ownerId: other, contactId: me });
      if (!known) return res.status(403).json({ error: 'This person only accepts messages from contacts' });
    }

    const message = await Message.create({
      senderId: me,
      receiverId: other,
      content: content || 'Attachment',
      attachments
    });

    // Keep both sides' contact lists in sync once a conversation starts.
    await Contact.bulkWrite([
      { updateOne: { filter: { ownerId: me, contactId: other }, update: { $setOnInsert: { ownerId: me, contactId: other } }, upsert: true } },
      { updateOne: { filter: { ownerId: other, contactId: me }, update: { $setOnInsert: { ownerId: other, contactId: me } }, upsert: true } }
    ]);

    const io = getIO();
    if (io) io.to(other).emit('receive_message', message);

    res.status(201).json(message);
  } catch (err) {
    console.error('conversations.send error', err);
    res.status(500).json({ error: 'server error' });
  }
});

// POST /api/conversations/:userId/read
router.post('/conversations/:userId/read', async (req, res) => {
  try {
    const result = await Message.updateMany(
      { senderId: req.params.userId, receiverId: req.user.userId, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ modifiedCount: result.modifiedCount });
  } catch (err) {
    console.error('conversations.read error', err);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;
