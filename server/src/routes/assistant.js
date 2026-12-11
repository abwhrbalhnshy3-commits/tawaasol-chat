const express = require('express');
const router = express.Router();
const { requireAuth } = require('../auth');
const { assistantReply } = require('../assistant');

router.post('/', requireAuth, async (req, res) => {
  try {
    const message = String(req.body.message || '').trim();
    if (!message) return res.status(400).json({ error: 'اكتب رسالتك أولاً' });
    const history = Array.isArray(req.body.history) ? req.body.history.slice(-12) : [];
    const result = await assistantReply(message.slice(0, 4000), history);
    res.json(result);
  } catch (err) {
    console.error('assistant error', err);
    res.status(500).json({ error: 'تعذّر الاتصال بالمساعد' });
  }
});

module.exports = router;
