const router = require('express').Router();
const Contact = require('../models/Contact');
const ConnectionRequest = require('../models/ConnectionRequest');
const User = require('../models/User');
const { ensureUser } = require('../lib/users');

async function withNames(requests, idField) {
  const ids = requests.map(r => r[idField]);
  const users = await User.find({ userId: { $in: ids } }).lean();
  const byId = new Map(users.map(u => [u.userId, u]));
  return requests.map(r => ({
    id: r._id,
    userId: r[idField],
    displayName: (byId.get(r[idField]) && byId.get(r[idField]).displayName) || r[idField],
    status: (byId.get(r[idField]) && byId.get(r[idField]).status) || '',
    createdAt: r.createdAt
  }));
}

// GET /api/connection-requests
router.get('/connection-requests', async (req, res) => {
  try {
    const me = req.user.userId;
    const [incoming, outgoing] = await Promise.all([
      ConnectionRequest.find({ toUserId: me, status: 'pending' }).sort({ createdAt: -1 }).lean(),
      ConnectionRequest.find({ fromUserId: me, status: 'pending' }).sort({ createdAt: -1 }).lean()
    ]);
    res.json({
      incoming: await withNames(incoming, 'fromUserId'),
      outgoing: await withNames(outgoing, 'toUserId')
    });
  } catch (err) {
    console.error('requests.list error', err);
    res.status(500).json({ error: 'server error' });
  }
});

// POST /api/connection-requests { toUserId }
router.post('/connection-requests', async (req, res) => {
  try {
    const me = req.user.userId;
    const toUserId = String((req.body || {}).toUserId || '').trim();
    if (!toUserId) return res.status(400).json({ error: 'toUserId is required' });
    if (toUserId === me) return res.status(400).json({ error: 'You cannot request yourself' });

    const target = await User.findOne({ userId: toUserId }).lean();
    if (!target) return res.status(404).json({ error: 'No user with that ID' });

    const existingContact = await Contact.countDocuments({ ownerId: me, contactId: toUserId });
    if (existingContact) return res.status(409).json({ error: 'Already in your contacts' });

    const existing = await ConnectionRequest.findOne({
      $or: [
        { fromUserId: me, toUserId, status: 'pending' },
        { fromUserId: toUserId, toUserId: me, status: 'pending' }
      ]
    }).lean();
    if (existing) return res.status(409).json({ error: 'A request is already pending' });

    const request = await ConnectionRequest.create({ fromUserId: me, toUserId });
    res.status(201).json({ id: request._id, userId: toUserId, displayName: target.displayName || toUserId, createdAt: request.createdAt });
  } catch (err) {
    console.error('requests.create error', err);
    res.status(500).json({ error: 'server error' });
  }
});

// POST /api/connection-requests/:id/accept
router.post('/connection-requests/:id/accept', async (req, res) => {
  try {
    const me = req.user.userId;
    const request = await ConnectionRequest.findOne({ _id: req.params.id, toUserId: me, status: 'pending' });
    if (!request) return res.status(404).json({ error: 'Request not found' });

    request.status = 'accepted';
    request.respondedAt = new Date();
    await request.save();

    await Promise.all([ensureUser(request.fromUserId), ensureUser(me)]);
    await Contact.bulkWrite([
      { updateOne: { filter: { ownerId: me, contactId: request.fromUserId }, update: { $setOnInsert: { ownerId: me, contactId: request.fromUserId } }, upsert: true } },
      { updateOne: { filter: { ownerId: request.fromUserId, contactId: me }, update: { $setOnInsert: { ownerId: request.fromUserId, contactId: me } }, upsert: true } }
    ]);

    res.json({ ok: true, userId: request.fromUserId });
  } catch (err) {
    console.error('requests.accept error', err);
    res.status(500).json({ error: 'server error' });
  }
});

// POST /api/connection-requests/:id/decline
router.post('/connection-requests/:id/decline', async (req, res) => {
  try {
    const request = await ConnectionRequest.findOne({ _id: req.params.id, toUserId: req.user.userId, status: 'pending' });
    if (!request) return res.status(404).json({ error: 'Request not found' });

    request.status = 'declined';
    request.respondedAt = new Date();
    await request.save();
    res.json({ ok: true });
  } catch (err) {
    console.error('requests.decline error', err);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;
