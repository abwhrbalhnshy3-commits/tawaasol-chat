const router = require('express').Router();
const Settings = require('../models/Settings');

const DEFAULTS = { notificationSound: true, messagePrivacy: 'contacts', readReceipts: true };

async function loadSettings(userId) {
  return Settings.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId, ...DEFAULTS } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

function serialize(doc) {
  return {
    notificationSound: doc.notificationSound,
    messagePrivacy: doc.messagePrivacy,
    readReceipts: doc.readReceipts
  };
}

router.get('/settings', async (req, res) => {
  try {
    res.json(serialize(await loadSettings(req.user.userId)));
  } catch (err) {
    console.error('settings.get error', err);
    res.status(500).json({ error: 'server error' });
  }
});

router.patch('/settings', async (req, res) => {
  try {
    const { notificationSound, messagePrivacy, readReceipts } = req.body || {};
    const update = {};
    if (typeof notificationSound === 'boolean') update.notificationSound = notificationSound;
    if (typeof readReceipts === 'boolean') update.readReceipts = readReceipts;
    if (['everyone', 'contacts', 'nobody'].includes(messagePrivacy)) update.messagePrivacy = messagePrivacy;

    const doc = await Settings.findOneAndUpdate(
      { userId: req.user.userId },
      { $set: update, $setOnInsert: { userId: req.user.userId } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json(serialize(doc));
  } catch (err) {
    console.error('settings.patch error', err);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;
