const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const Message = require('../models/Message');
const User = require('../models/User');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').slice(0, 12);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
  }
});

const upload = multer({ storage, limits: { fileSize: 15 * 1024 * 1024 } });

// POST /api/upload — multipart field "file"
router.post('/upload', (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    res.status(201).json({
      url: `/uploads/${req.file.filename}`,
      name: req.file.originalname,
      mime: req.file.mimetype,
      size: req.file.size
    });
  });
});

// GET /api/media?type=image|document|all
router.get('/media', async (req, res) => {
  try {
    const me = req.user.userId;
    const type = req.query.type || 'all';
    const messages = await Message.find({
      $or: [{ senderId: me }, { receiverId: me }],
      'attachments.0': { $exists: true }
    }).sort({ timestamp: -1 }).limit(300).lean();

    const items = [];
    for (const m of messages) {
      const other = m.senderId === me ? m.receiverId : m.senderId;
      for (const a of m.attachments || []) {
        items.push({
          id: `${m._id}-${a.url}`,
          messageId: m._id,
          url: a.url,
          name: a.name,
          mime: a.mime,
          size: a.size,
          createdAt: m.timestamp,
          counterpartId: other,
          senderId: m.senderId
        });
      }
    }

    const others = await User.find({ userId: { $in: [...new Set(items.map(i => i.counterpartId))] } }).lean();
    const byId = new Map(others.map(u => [u.userId, u]));
    for (const item of items) {
      const u = byId.get(item.counterpartId);
      item.counterpartName = (u && u.displayName) || item.counterpartId;
    }

    const filtered = type === 'image'
      ? items.filter(i => (i.mime || '').startsWith('image/'))
      : type === 'document'
        ? items.filter(i => !(i.mime || '').startsWith('image/'))
        : items;

    res.json(filtered);
  } catch (err) {
    console.error('media.list error', err);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;
