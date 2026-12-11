/* Idempotent demo data for the web client.
 * Usage: docker compose exec app node scripts/seed.js
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const User = require('../models/User');
const Contact = require('../models/Contact');
const ConnectionRequest = require('../models/ConnectionRequest');
const Settings = require('../models/Settings');
const Message = require('../models/Message');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const PEOPLE = [
  { userId: 'demo', displayName: 'Demo User', status: 'Available' },
  { userId: 'layla', displayName: 'Layla Haddad', status: 'In a meeting' },
  { userId: 'omar', displayName: 'Omar Nasser', status: 'Available' },
  { userId: 'sara', displayName: 'Sara Ali', status: 'Busy' },
  { userId: 'yousef', displayName: 'Yousef Saleh', status: 'Available' },
  { userId: 'nour', displayName: 'Nour Ibrahim', status: 'At the gym' },
  { userId: 'khalid', displayName: 'Khalid Farouk', status: 'Available' }
];

const FILES = {
  'seed-design.svg': `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><rect width="640" height="420" fill="url(#g)"/><circle cx="120" cy="110" r="58" fill="#ffffff" opacity=".18"/><rect x="70" y="230" width="300" height="18" rx="9" fill="#ffffff" opacity=".85"/><rect x="70" y="264" width="220" height="14" rx="7" fill="#ffffff" opacity=".55"/><rect x="70" y="296" width="260" height="14" rx="7" fill="#ffffff" opacity=".35"/></svg>`,
  'seed-chart.svg': `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><rect width="640" height="420" fill="#0f172a"/><g fill="#38bdf8"><rect x="70" y="250" width="60" height="100" rx="8"/><rect x="160" y="200" width="60" height="150" rx="8"/><rect x="250" y="140" width="60" height="210" rx="8"/><rect x="340" y="180" width="60" height="170" rx="8"/><rect x="430" y="90" width="60" height="260" rx="8"/></g><rect x="70" y="60" width="300" height="16" rx="8" fill="#e2e8f0" opacity=".8"/></svg>`,
  'seed-notes.txt': 'Project notes\n\n- Confirm the launch date\n- Review the new onboarding copy\n- Send the revised budget\n',
  'seed-budget.csv': 'item,amount\nDesign,1200\nDevelopment,4800\nSupport,600\n'
};

function ago(ms) {
  return new Date(Date.now() - ms);
}

async function main() {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/twasol_chat';
  await mongoose.connect(uri);

  const existing = await Message.countDocuments({ senderId: 'demo' });
  if (existing > 0) {
    console.log('Demo data already present — nothing to do.');
    await mongoose.disconnect();
    return;
  }

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  for (const [name, body] of Object.entries(FILES)) {
    fs.writeFileSync(path.join(UPLOAD_DIR, name), body);
  }

  for (const person of PEOPLE) {
    await User.updateOne(
      { userId: person.userId },
      { $set: { displayName: person.displayName, status: person.status }, $setOnInsert: { userId: person.userId } },
      { upsert: true }
    );
  }

  const pairs = [['demo', 'layla'], ['demo', 'omar'], ['demo', 'sara']];
  for (const [a, b] of pairs) {
    await Contact.updateOne({ ownerId: a, contactId: b }, { $setOnInsert: { ownerId: a, contactId: b } }, { upsert: true });
    await Contact.updateOne({ ownerId: b, contactId: a }, { $setOnInsert: { ownerId: b, contactId: a } }, { upsert: true });
  }

  await Settings.updateOne(
    { userId: 'demo' },
    { $set: { notificationSound: true, messagePrivacy: 'everyone', readReceipts: true }, $setOnInsert: { userId: 'demo' } },
    { upsert: true }
  );

  await ConnectionRequest.updateOne(
    { fromUserId: 'yousef', toUserId: 'demo', status: 'pending' },
    { $setOnInsert: { fromUserId: 'yousef', toUserId: 'demo', status: 'pending', createdAt: ago(3 * HOUR) } },
    { upsert: true }
  );
  await ConnectionRequest.updateOne(
    { fromUserId: 'nour', toUserId: 'demo', status: 'pending' },
    { $setOnInsert: { fromUserId: 'nour', toUserId: 'demo', status: 'pending', createdAt: ago(26 * HOUR) } },
    { upsert: true }
  );
  await ConnectionRequest.updateOne(
    { fromUserId: 'demo', toUserId: 'khalid', status: 'pending' },
    { $setOnInsert: { fromUserId: 'demo', toUserId: 'khalid', status: 'pending', createdAt: ago(5 * HOUR) } },
    { upsert: true }
  );

  const image = (name) => [{
    url: `/uploads/${name}`,
    name,
    mime: 'image/svg+xml',
    size: fs.statSync(path.join(UPLOAD_DIR, name)).size
  }];
  const doc = (name, mime) => [{
    url: `/uploads/${name}`,
    name,
    mime,
    size: fs.statSync(path.join(UPLOAD_DIR, name)).size
  }];

  const messages = [
    // Layla — spans two days, two unread
    { senderId: 'layla', receiverId: 'demo', content: 'Morning! Did you get the design file I sent?', timestamp: ago(28 * HOUR), isRead: true },
    { senderId: 'demo', receiverId: 'layla', content: 'Yes — the gradient version looks great.', timestamp: ago(27 * HOUR), isRead: true },
    { senderId: 'layla', receiverId: 'demo', content: 'Perfect. I will share it with the client today.', timestamp: ago(26 * HOUR), isRead: true },
    { senderId: 'layla', receiverId: 'demo', content: 'Here is the final mockup for review.', timestamp: ago(2 * HOUR), isRead: false, attachments: image('seed-design.svg') },
    { senderId: 'layla', receiverId: 'demo', content: 'Let me know if the spacing works on mobile.', timestamp: ago(95 * MINUTE), isRead: false },

    // Omar — today
    { senderId: 'demo', receiverId: 'omar', content: 'Can you review the launch checklist?', timestamp: ago(9 * HOUR), isRead: true },
    { senderId: 'omar', receiverId: 'demo', content: 'On it — I will add comments by noon.', timestamp: ago(8 * HOUR), isRead: true },
    { senderId: 'omar', receiverId: 'demo', content: 'Numbers are attached.', timestamp: ago(50 * MINUTE), isRead: false, attachments: doc('seed-budget.csv', 'text/csv') },

    // Sara — yesterday, documents
    { senderId: 'demo', receiverId: 'sara', content: 'Sending over the meeting notes.', timestamp: ago(31 * HOUR), isRead: true, attachments: doc('seed-notes.txt', 'text/plain') },
    { senderId: 'sara', receiverId: 'demo', content: 'Thanks! The dashboard chart is below.', timestamp: ago(30 * HOUR), isRead: true, attachments: image('seed-chart.svg') },
    { senderId: 'demo', receiverId: 'sara', content: 'That reads much better than the old one.', timestamp: ago(29 * HOUR), isRead: true }
  ];

  await Message.insertMany(messages);
  console.log(`Seeded ${PEOPLE.length} users, ${pairs.length * 2} contacts, 3 requests and ${messages.length} messages.`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
