const express = require('express');
const router = express.Router();
const { Status, User } = require('../models');
const { requireAuth } = require('../auth');
const { publicUser } = require('../serialize');

router.get('/', requireAuth, async (req, res) => {
  try {
    const me = String(req.user._id);
    const statuses = await Status.find({ expiresAt: { $gt: new Date() } })
      .sort({ createdAt: 1 })
      .populate('userId', 'name phone avatar about lastSeen settings');

    const grouped = new Map();
    statuses.forEach((status) => {
      const user = status.userId;
      if (!user) return;
      const id = String(user._id);
      if (!grouped.has(id)) grouped.set(id, { user: publicUser(user), items: [], unseen: 0, mine: id === me });
      const entry = grouped.get(id);
      const viewed = status.views.some((v) => String(v.userId) === me);
      entry.items.push({ id: String(status._id), text: status.text, bg: status.bg, createdAt: status.createdAt, viewed, views: status.views.length });
      if (!viewed && id !== me) entry.unseen += 1;
    });

    res.json({ groups: Array.from(grouped.values()) });
  } catch (err) {
    console.error('status list error', err);
    res.status(500).json({ error: 'تعذّر جلب التحديثات' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) return res.status(400).json({ error: 'اكتب نص التحديث أولاً' });
    const status = await Status.create({
      userId: req.user._id,
      text: text.slice(0, 700),
      bg: String(req.body.bg || 'sunset').slice(0, 30),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
    res.json({ status: { id: String(status._id), text: status.text, bg: status.bg, createdAt: status.createdAt } });
  } catch (err) {
    console.error('status create error', err);
    res.status(500).json({ error: 'تعذّر نشر التحديث' });
  }
});

router.post('/:id/view', requireAuth, async (req, res) => {
  try {
    const status = await Status.findById(req.params.id);
    if (!status) return res.status(404).json({ error: 'التحديث غير موجود' });
    if (String(status.userId) === String(req.user._id)) return res.json({ ok: true });
    if (!status.views.some((v) => String(v.userId) === String(req.user._id))) {
      status.views.push({ userId: req.user._id, at: new Date() });
      await status.save();
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'تعذّر تحديث المشاهدات' });
  }
});

router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const status = await Status.findOne({ _id: req.params.id, userId: req.user._id });
    if (!status) return res.status(404).json({ error: 'التحديث غير موجود' });
    await status.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'تعذّر حذف التحديث' });
  }
});

module.exports = router;
