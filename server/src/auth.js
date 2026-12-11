const jwt = require('jsonwebtoken');
const { User } = require('./models');

const SECRET = process.env.JWT_SECRET || 'tawasol-dev-secret';
const EXPIRES = '30d';

function sign(user) {
  return jwt.sign({ uid: String(user._id) }, SECRET, { expiresIn: EXPIRES });
}

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' });
    const { uid } = jwt.verify(token, SECRET);
    const user = await User.findById(uid);
    if (!user) return res.status(401).json({ error: 'الحساب غير موجود' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'انتهت الجلسة، سجّل الدخول من جديد' });
  }
}

function verifySocketToken(token) {
  const decoded = jwt.verify(token, SECRET);
  return decoded.uid;
}

module.exports = { sign, requireAuth, verifySocketToken, SECRET };
