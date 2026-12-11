const User = require('../models/User');

// Returns the user document, creating it on first sight (login auto-creates users).
async function ensureUser(userId) {
  if (!userId) return null;
  return User.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId, displayName: userId, status: 'Available' } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

function publicUser(user) {
  if (!user) return null;
  return {
    userId: user.userId,
    displayName: user.displayName || user.userId,
    status: user.status || '',
    createdAt: user.createdAt
  };
}

module.exports = { ensureUser, publicUser };
