const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { User } = require('../models');
const { sign, requireAuth } = require('../auth');
const { publicUser } = require('../serialize');

function normalizePhone(value) {
  return String(value || '').replace(/[^\d+]/g, '');
}

function selfPayload(user) {
  return { ...publicUser(user), settings: user.settings };
}

router.post('/register', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const phone = normalizePhone(req.body.phone);
    const password = String(req.body.password || '');

    if (name.length < 2) return res.status(400).json({ error: 'الاسم قصير جداً' });
    if (phone.replace('+', '').length < 6) return res.status(400).json({ error: 'رقم الجوال غير صالح' });
    if (password.length < 6) return res.status(400).json({ error: 'كلمة المرور يجب أن تكون ٦ أحرف على الأقل' });

    const exists = await User.findOne({ phone });
    if (exists) return res.status(400).json({ error: 'رقم الجوال مسجّل بالفعل' });

    const user = await User.create({ name, phone, passwordHash: await bcrypt.hash(password, 10) });
    return res.json({ token: sign(user), user: selfPayload(user) });
  } catch (err) {
    console.error('register error', err);
    return res.status(500).json({ error: 'تعذّر إنشاء الحساب' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const phone = normalizePhone(req.body.phone);
    const password = String(req.body.password || '');
    const user = await User.findOne({ phone });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(400).json({ error: 'رقم الجوال أو كلمة المرور غير صحيحة' });
    }
    user.lastSeen = new Date();
    await user.save();
    return res.json({ token: sign(user), user: selfPayload(user) });
  } catch (err) {
    console.error('login error', err);
    return res.status(500).json({ error: 'تعذّر تسجيل الدخول' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: selfPayload(req.user) });
});

router.patch('/me', requireAuth, async (req, res) => {
  try {
    const { name, about, avatar, settings } = req.body;
    if (typeof name === 'string' && name.trim().length >= 2) req.user.name = name.trim();
    if (typeof about === 'string') req.user.about = about.slice(0, 140);
    if (typeof avatar === 'string') req.user.avatar = avatar;
    if (settings && typeof settings === 'object') {
      ['showLastSeen', 'readReceipts', 'profilePhotoVisible'].forEach((key) => {
        if (typeof settings[key] === 'boolean') req.user.settings[key] = settings[key];
      });
    }
    await req.user.save();
    res.json({ user: selfPayload(req.user) });
  } catch (err) {
    console.error('update me error', err);
    res.status(500).json({ error: 'تعذّر تحديث الملف الشخصي' });
  }
});

router.post('/logout', requireAuth, (req, res) => {
  res.json({ ok: true });
});

module.exports = router;
