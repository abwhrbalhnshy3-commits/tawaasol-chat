const router = require('express').Router();
const User = require('../models/User');
const { ensureUser, publicUser } = require('../lib/users');

// GET /api/me — current profile
router.get('/me', async (req, res) => {
  try {
    const user = await ensureUser(req.user.userId);
    res.json(publicUser(user));
  } catch (err) {
    console.error('me.get error', err);
    res.status(500).json({ error: 'server error' });
  }
});

// PATCH /api/me — update display name and status
router.patch('/me', async (req, res) => {
  try {
    const { displayName, status } = req.body || {};
    const update = {};
    if (typeof displayName === 'string' && displayName.trim()) update.displayName = displayName.trim().slice(0, 60);
    if (typeof status === 'string') update.status = status.trim().slice(0, 140);

    await ensureUser(req.user.userId);
    const user = await User.findOneAndUpdate({ userId: req.user.userId }, { $set: update }, { new: true });
    res.json(publicUser(user));
  } catch (err) {
    console.error('me.patch error', err);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;
