const express = require('express');
const router = express.Router();
const { User } = require('../models');
const { requireAuth } = require('../auth');
const { publicUser } = require('../serialize');

router.get('/', requireAuth, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const filter = { _id: { $ne: req.user._id } };
    if (q) {
      filter.$or = [{ name: { $regex: q, $options: 'i' } }, { phone: { $regex: q, $options: 'i' } }];
    }
    const users = await User.find(filter).sort({ name: 1 }).limit(200);
    res.json({ users: users.map((u) => publicUser(u)) });
  } catch (err) {
    console.error('users error', err);
    res.status(500).json({ error: 'تعذّر جلب جهات الاتصال' });
  }
});

router.get('/:id', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
    const payload = publicUser(user);
    if (!user.settings.profilePhotoVisible && String(user._id) !== String(req.user._id)) payload.avatar = '';
    res.json({ user: payload });
  } catch (err) {
    res.status(404).json({ error: 'المستخدم غير موجود' });
  }
});

module.exports = router;
