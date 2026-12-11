const express = require('express');
const router = express.Router();
const { CallLog, User } = require('../models');
const { requireAuth } = require('../auth');
const { publicUser } = require('../serialize');
const realtime = require('../realtime');

router.get('/', requireAuth, async (req, res) => {
  try {
    const me = String(req.user._id);
    const calls = await CallLog.find({ $or: [{ callerId: req.user._id }, { calleeId: req.user._id }] })
      .sort({ createdAt: -1 })
      .limit(60)
      .populate('callerId calleeId', 'name phone avatar about lastSeen');

    const payload = calls.map((call) => {
      const outgoing = String(call.callerId._id) === me;
      const other = outgoing ? call.calleeId : call.callerId;
      return {
        id: String(call._id),
        user: publicUser(other),
        direction: outgoing ? 'out' : 'in',
        type: call.type,
        status: call.status,
        duration: call.duration,
        createdAt: call.createdAt,
      };
    });
    res.json({ calls: payload });
  } catch (err) {
    console.error('calls list error', err);
    res.status(500).json({ error: 'تعذّر جلب سجل المكالمات' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const callee = await User.findById(req.body.calleeId);
    if (!callee) return res.status(404).json({ error: 'المستخدم غير موجود' });
    const incoming = req.body.direction === 'in';
    const call = await CallLog.create({
      callerId: incoming ? callee._id : req.user._id,
      calleeId: incoming ? req.user._id : callee._id,
      type: req.body.type === 'video' ? 'video' : 'audio',
      status: ['answered', 'missed', 'declined'].includes(req.body.status) ? req.body.status : 'missed',
      duration: Number(req.body.duration) || 0,
    });
    realtime.toUser(callee._id, 'calls:updated', { callId: String(call._id) });
    res.json({ ok: true, id: String(call._id) });
  } catch (err) {
    console.error('call log error', err);
    res.status(500).json({ error: 'تعذّر تسجيل المكالمة' });
  }
});

module.exports = router;
