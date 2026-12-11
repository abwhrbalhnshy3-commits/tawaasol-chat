const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const { Chat, Message, User } = require('../models');
const { requireAuth } = require('../auth');
const { chatForUser, messageForClient } = require('../serialize');
const realtime = require('../realtime');

const MEMBER_FIELDS = 'name phone avatar about lastSeen settings';

async function loadChatFor(chatId, userId) {
  const chat = await Chat.findOne({ _id: chatId, members: userId }).populate('members', MEMBER_FIELDS);
  return chat;
}

async function broadcastMessage(chat, message) {
  const payload = { message: messageForClient(message), chatId: String(chat._id) };
  chat.members.forEach((member) => realtime.toUser(member._id || member, 'message:new', payload));
}

router.get('/', requireAuth, async (req, res) => {
  try {
    const me = req.user._id;
    const chats = await Chat.find({ members: me }).sort({ lastMessageAt: -1 }).limit(120).populate('members', MEMBER_FIELDS);
    const chatIds = chats.map((c) => c._id);

    const lastAgg = await Message.aggregate([
      { $match: { chatId: { $in: chatIds }, deletedForEveryone: { $ne: true } } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: '$chatId', doc: { $first: '$$ROOT' } } },
    ]);
    const unreadAgg = await Message.aggregate([
      { $match: { chatId: { $in: chatIds }, senderId: { $ne: me }, deletedForEveryone: { $ne: true } } },
      { $project: { chatId: 1, unread: { $cond: [{ $in: [me, '$readBy'] }, 0, 1] } } },
      { $group: { _id: '$chatId', count: { $sum: '$unread' } } },
    ]);

    const lastMap = new Map(lastAgg.map((row) => [String(row._id), row.doc]));
    const unreadMap = new Map(unreadAgg.map((row) => [String(row._id), row.count]));

    const payload = chats.map((chat) => {
      const last = lastMap.get(String(chat._id));
      return chatForUser(chat, me, {
        unread: unreadMap.get(String(chat._id)) || 0,
        lastMessage: last ? messageForClient(last) : null,
      });
    });

    res.json({ chats: payload });
  } catch (err) {
    console.error('chats list error', err);
    res.status(500).json({ error: 'تعذّر جلب المحادثات' });
  }
});

router.post('/direct', requireAuth, async (req, res) => {
  try {
    const otherId = req.body.userId;
    if (!otherId || !mongoose.isValidObjectId(otherId)) return res.status(400).json({ error: 'مستخدم غير صالح' });
    if (String(otherId) === String(req.user._id)) return res.status(400).json({ error: 'لا يمكن بدء محادثة مع نفسك' });
    const other = await User.findById(otherId);
    if (!other) return res.status(404).json({ error: 'المستخدم غير موجود' });

    let chat = await Chat.findOne({ type: 'direct', members: { $all: [req.user._id, other._id], $size: 2 } });
    if (!chat) {
      chat = await Chat.create({
        type: 'direct',
        members: [req.user._id, other._id],
        createdBy: req.user._id,
        lastMessageAt: new Date(),
      });
      chat.members.forEach((member) => realtime.toUser(member, 'chat:updated', { chatId: String(chat._id) }));
    }
    const populated = await chat.populate('members', MEMBER_FIELDS);
    res.json({ chat: chatForUser(populated, req.user._id, { unread: 0, lastMessage: null }) });
  } catch (err) {
    console.error('direct chat error', err);
    res.status(500).json({ error: 'تعذّر إنشاء المحادثة' });
  }
});

router.post('/group', requireAuth, async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const memberIds = Array.isArray(req.body.memberIds) ? req.body.memberIds.filter((id) => mongoose.isValidObjectId(id)) : [];
    if (name.length < 2) return res.status(400).json({ error: 'اكتب اسماً للمجموعة' });
    const members = [...new Set([String(req.user._id), ...memberIds.map(String)])];

    const chat = await Chat.create({
      type: 'group',
      name,
      members,
      admins: [req.user._id],
      createdBy: req.user._id,
      lastMessageAt: new Date(),
    });
    const system = await Message.create({
      chatId: chat._id,
      senderId: req.user._id,
      senderName: req.user.name,
      type: 'system',
      text: `أنشأ ${req.user.name} المجموعة`,
      readBy: [req.user._id],
    });
    chat.lastMessageAt = system.createdAt;
    await chat.save();

    const populated = await chat.populate('members', MEMBER_FIELDS);
    members.forEach((member) => realtime.toUser(member, 'chat:updated', { chatId: String(chat._id) }));
    await broadcastMessage(populated, system);
    res.json({ chat: chatForUser(populated, req.user._id, { unread: 0, lastMessage: messageForClient(system) }) });
  } catch (err) {
    console.error('group chat error', err);
    res.status(500).json({ error: 'تعذّر إنشاء المجموعة' });
  }
});

router.get('/:id', requireAuth, async (req, res) => {
  try {
    const chat = await loadChatFor(req.params.id, req.user._id);
    if (!chat) return res.status(404).json({ error: 'المحادثة غير موجودة' });
    res.json({ chat: chatForUser(chat, req.user._id) });
  } catch (err) {
    res.status(404).json({ error: 'المحادثة غير موجودة' });
  }
});

router.patch('/:id', requireAuth, async (req, res) => {
  try {
    const me = req.user._id;
    const chat = await Chat.findOne({ _id: req.params.id, members: me });
    if (!chat) return res.status(404).json({ error: 'المحادثة غير موجودة' });

    const updates = {};
    ['pinned', 'muted', 'archived'].forEach((key) => {
      if (typeof req.body[key] === 'boolean') {
        const field = `${key}By`;
        updates[req.body[key] ? '$addToSet' : '$pull'] = { [field]: me };
      }
    });
    if (chat.type === 'group') {
      if (typeof req.body.name === 'string' && req.body.name.trim().length >= 2) updates.$set = { ...(updates.$set || {}), name: req.body.name.trim() };
      if (typeof req.body.avatar === 'string') updates.$set = { ...(updates.$set || {}), avatar: req.body.avatar };
      if (Array.isArray(req.body.addMembers)) {
        updates.$addToSet = { ...(updates.$addToSet || {}), members: { $each: req.body.addMembers.filter((id) => mongoose.isValidObjectId(id)) } };
      }
    }
    if (Object.keys(updates).length) await Chat.updateOne({ _id: chat._id }, updates);

    const fresh = await Chat.findById(chat._id);
    if (updates.$addToSet && updates.$addToSet.members) {
      const added = updates.$addToSet.members.$each || [];
      added.forEach((id) => realtime.toUser(id, 'chat:updated', { chatId: String(chat._id) }));
    }
    res.json({ chat: chatForUser(await fresh.populate('members', MEMBER_FIELDS), me) });
  } catch (err) {
    console.error('chat patch error', err);
    res.status(500).json({ error: 'تعذّر تحديث المحادثة' });
  }
});

router.post('/:id/leave', requireAuth, async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, members: req.user._id });
    if (!chat) return res.status(404).json({ error: 'المحادثة غير موجودة' });
    if (chat.type !== 'group') return res.status(400).json({ error: 'لا يمكن مغادرة محادثة فردية' });

    const system = await Message.create({
      chatId: chat._id,
      senderId: req.user._id,
      senderName: req.user.name,
      type: 'system',
      text: `غادر ${req.user.name} المجموعة`,
      readBy: [req.user._id],
    });
    chat.members = chat.members.filter((id) => String(id) !== String(req.user._id));
    chat.lastMessageAt = system.createdAt;
    await chat.save();
    await broadcastMessage(chat, system);
    res.json({ ok: true });
  } catch (err) {
    console.error('leave chat error', err);
    res.status(500).json({ error: 'تعذّر مغادرة المجموعة' });
  }
});

router.get('/:id/messages', requireAuth, async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, members: req.user._id });
    if (!chat) return res.status(404).json({ error: 'المحادثة غير موجودة' });

    const limit = Math.min(Number(req.query.limit) || 60, 100);
    const filter = { chatId: chat._id, deletedFor: { $ne: req.user._id } };
    if (req.query.before) filter.createdAt = { $lt: new Date(req.query.before) };

    const messages = await Message.find(filter).sort({ createdAt: -1 }).limit(limit);
    res.json({ messages: messages.reverse().map(messageForClient) });
  } catch (err) {
    console.error('messages list error', err);
    res.status(500).json({ error: 'تعذّر جلب الرسائل' });
  }
});

router.post('/:id/messages', requireAuth, async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, members: req.user._id }).populate('members', MEMBER_FIELDS);
    if (!chat) return res.status(404).json({ error: 'المحادثة غير موجودة' });

    const type = ['text', 'image', 'audio', 'video'].includes(req.body.type) ? req.body.type : 'text';
    const text = String(req.body.text || '').slice(0, 4000);
    const mediaUrl = String(req.body.mediaUrl || '');
    if (type === 'text' && !text.trim()) return res.status(400).json({ error: 'الرسالة فارغة' });
    if (type !== 'text' && !mediaUrl) return res.status(400).json({ error: 'الملف غير صالح' });

    let replyTo = null;
    if (req.body.replyToId && mongoose.isValidObjectId(req.body.replyToId)) {
      const original = await Message.findById(req.body.replyToId);
      if (original && String(original.chatId) === String(chat._id)) {
        replyTo = {
          id: String(original._id),
          name: String(original.senderId) === String(req.user._id) ? 'أنت' : original.senderName || '',
          text: original.text || (original.type === 'image' ? 'صورة' : original.type === 'audio' ? 'رسالة صوتية' : ''),
          type: original.type,
        };
      }
    }

    const message = await Message.create({
      chatId: chat._id,
      senderId: req.user._id,
      senderName: req.user.name,
      type,
      text,
      mediaUrl,
      duration: Number(req.body.duration) || 0,
      replyTo,
      readBy: [req.user._id],
    });

    chat.lastMessageAt = message.createdAt;
    await chat.save();
    await broadcastMessage(chat, message);

    res.json({ message: messageForClient(message) });
  } catch (err) {
    console.error('send message error', err);
    res.status(500).json({ error: 'تعذّر إرسال الرسالة' });
  }
});

router.post('/:id/read', requireAuth, async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, members: req.user._id });
    if (!chat) return res.status(404).json({ error: 'المحادثة غير موجودة' });

    await Message.updateMany(
      { chatId: chat._id, senderId: { $ne: req.user._id }, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );

    if (req.user.settings.readReceipts) {
      chat.members
        .filter((member) => String(member) !== String(req.user._id))
        .forEach((member) => realtime.toUser(member, 'message:read', { chatId: String(chat._id), userId: String(req.user._id) }));
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('read error', err);
    res.status(500).json({ error: 'تعذّر تحديث حالة القراءة' });
  }
});

module.exports = router;
