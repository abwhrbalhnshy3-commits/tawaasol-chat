const router = require('express').Router();
const Message = require('../models/Message');
const User = require('../models/User');

// GET /api/search?q= — search message history
router.get('/search', async (req, res) => {
  try {
    const me = req.user.userId;
    const q = String(req.query.q || '').trim();
    if (!q) return res.json([]);

    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const messages = await Message.find({
      $or: [{ senderId: me }, { receiverId: me }],
      content: { $regex: escaped, $options: 'i' }
    }).sort({ timestamp: -1 }).limit(60).lean();

    const ids = [...new Set(messages.map(m => (m.senderId === me ? m.receiverId : m.senderId)))];
    const users = await User.find({ userId: { $in: ids } }).lean();
    const byId = new Map(users.map(u => [u.userId, u]));

    res.json(messages.map(m => {
      const other = m.senderId === me ? m.receiverId : m.senderId;
      const u = byId.get(other);
      return {
        id: m._id,
        counterpartId: other,
        counterpartName: (u && u.displayName) || other,
        senderId: m.senderId,
        content: m.content,
        hasAttachments: !!(m.attachments && m.attachments.length),
        timestamp: m.timestamp
      };
    }));
  } catch (err) {
    console.error('search.error', err);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;
