const router = require('express').Router();
const Contact = require('../models/Contact');
const Message = require('../models/Message');
const ConnectionRequest = require('../models/ConnectionRequest');
const User = require('../models/User');
const { ensureUser } = require('../lib/users');

async function decorate(userId, contactId) {
  const [user, last, unread] = await Promise.all([
    User.findOne({ userId: contactId }).lean(),
    Message.findOne({
      $or: [
        { senderId: userId, receiverId: contactId },
        { senderId: contactId, receiverId: userId }
      ]
    }).sort({ timestamp: -1 }).lean(),
    Message.countDocuments({ senderId: contactId, receiverId: userId, isRead: false })
  ]);

  return {
    userId: contactId,
    displayName: (user && user.displayName) || contactId,
    status: (user && user.status) || '',
    lastMessage: last ? last.content : '',
    lastMessageAt: last ? last.timestamp : null,
    unread
  };
}

// GET /api/contacts
router.get('/contacts', async (req, res) => {
  try {
    const me = req.user.userId;
    const contacts = await Contact.find({ ownerId: me }).lean();
    const rows = await Promise.all(contacts.map(c => decorate(me, c.contactId)));
    rows.sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
    res.json(rows);
  } catch (err) {
    console.error('contacts.list error', err);
    res.status(500).json({ error: 'server error' });
  }
});

// POST /api/contacts { userId }
router.post('/contacts', async (req, res) => {
  try {
    const me = req.user.userId;
    const contactId = String((req.body || {}).userId || '').trim();
    if (!contactId) return res.status(400).json({ error: 'userId is required' });
    if (contactId === me) return res.status(400).json({ error: 'You cannot add yourself' });

    const target = await User.findOne({ userId: contactId }).lean();
    if (!target) return res.status(404).json({ error: 'No user with that ID' });

    await Contact.updateOne({ ownerId: me, contactId }, { $setOnInsert: { ownerId: me, contactId } }, { upsert: true });
    res.status(201).json(await decorate(me, contactId));
  } catch (err) {
    console.error('contacts.create error', err);
    res.status(500).json({ error: 'server error' });
  }
});

// DELETE /api/contacts/:userId
router.delete('/contacts/:userId', async (req, res) => {
  try {
    await Contact.deleteOne({ ownerId: req.user.userId, contactId: req.params.userId });
    res.json({ ok: true });
  } catch (err) {
    console.error('contacts.delete error', err);
    res.status(500).json({ error: 'server error' });
  }
});

// GET /api/users?q= — kept here so the contacts page can search people
router.get('/directory', async (req, res) => {
  try {
    const me = req.user.userId;
    const q = String(req.query.q || '').trim();
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = q
      ? { userId: { $regex: escaped, $options: 'i', $ne: me } }
      : { userId: { $ne: me } };

    const [users, contacts, pending] = await Promise.all([
      User.find(filter).limit(20).lean(),
      Contact.find({ ownerId: me }).lean(),
      ConnectionRequest.find({ fromUserId: me, status: 'pending' }).lean()
    ]);

    const contactIds = new Set(contacts.map(c => c.contactId));
    const pendingIds = new Set(pending.map(p => p.toUserId));

    res.json(users.map(u => ({
      userId: u.userId,
      displayName: u.displayName || u.userId,
      status: u.status || '',
      isContact: contactIds.has(u.userId),
      requestPending: pendingIds.has(u.userId)
    })));
  } catch (err) {
    console.error('directory error', err);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;
