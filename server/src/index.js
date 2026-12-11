const path = require('path');
const fs = require('fs');
const http = require('http');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const realtime = require('./realtime');
const { attachSocket } = require('./socket');

const PORT = Number(process.env.PORT) || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://mongo:27017/tawasol';

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('قاعدة البيانات متصلة');

  const app = express();
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '2mb' }));

  const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
  fs.mkdirSync(uploadDir, { recursive: true });
  app.use('/uploads', express.static(uploadDir, { maxAge: '7d', immutable: true }));

  app.get('/api/health', (req, res) => res.json({ ok: true, uptime: process.uptime() }));
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/users', require('./routes/users'));
  app.use('/api/chats', require('./routes/chats'));
  app.use('/api/messages', require('./routes/messages'));
  app.use('/api/status', require('./routes/status'));
  app.use('/api/calls', require('./routes/calls'));
  app.use('/api/assistant', require('./routes/assistant'));
  app.use('/api/upload', require('./routes/upload'));

  app.use('/api', (req, res) => res.status(404).json({ error: 'المسار غير موجود' }));

  const server = http.createServer(app);
  const io = new Server(server, {
    path: '/socket.io',
    cors: { origin: true, credentials: true },
  });
  realtime.setIO(io);
  attachSocket(io);

  server.listen(PORT, '0.0.0.0', () => console.log(`خادم تواصل يعمل على المنفذ ${PORT}`));
}

main().catch((err) => {
  console.error('فشل بدء الخادم', err);
  process.exit(1);
});
