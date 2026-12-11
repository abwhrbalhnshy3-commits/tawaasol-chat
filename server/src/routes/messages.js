const express = require('express');
const router = express.Router();
const { Chat, Message } = require('../models');
const { requireAuth } = require('../auth');
const { messageForClient } = require('../serialize');
const realtime = require('../realtime');

router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ error: 'الرسالة غير موجودة' });
    const chat = await Chat.findOne({ _id: message.chatId, members: req.user._id });
    if (!chat) return res.status(403).json({ error: 'غير مسموح' });

    const everyone = req.query.everyone === '1';
    if (everyone) {
      if (String(message.senderId) !== String(req.user._id)) return res.status(403).json({ error: 'يمكنك حذف رسائلك فقط للجميع' });
      message.deletedForEveryone = true;
      message.text = '';
      message.mediaUrl = '';
      await message.save();
      chat.members.forEach((member) =>
        realtime.toUser(member, 'message:deleted', {
          chatId: String(chat._id),
          messageId: String(message._id),
          forEveryone: true,
        })
      );
    } else {
      if (!message.deletedFor.some((id) => String(id) === String(req.user._id))) {
        message.deletedFor.push(req.user._id);
        await message.save();
      }
      realtime.toUser(req.user._id, 'message:deleted', { chatId: String(chat._id), messageId: String(message._id) });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('delete message error', err);
    res.status(500).json({ error: 'تعذّر حذف الرسالة' });
  }
});

router.post('/:id/reactions', requireAuth, async (req, res) => {
  try {
    const emoji = String(req.body.emoji || '').slice(0, 8);
    if (!emoji) return res.status(400).json({ error: 'اختر تفاعلاً' });

    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ error: 'الرسالة غير موجودة' });
    const chat = await Chat.findOne({ _id: message.chatId, members: req.user._id });
    if (!chat) return res.status(403).json({ error: 'غير مسموح' });

    const mine = message.reactions.find((r) => String(r.userId) === String(req.user._id));
    if (mine && mine.emoji === emoji) {
      message.reactions = message.reactions.filter((r) => String(r.userId) !== String(req.user._id));
    } else if (mine) {
      mine.emoji = emoji;
    } else {
      message.reactions.push({ userId: req.user._id, emoji });
    }
    await message.save();

    const reactions = message.reactions.map((r) => ({ userId: String(r.userId), emoji: r.emoji }));
    chat.members.forEach((member) => realtime.toUser(member, 'message:reaction', { chatId: String(chat._id), messageId: String(message._id), reactions }));
    res.json({ message: messageForClient(message) });
  } catch (err) {
    console.error('reaction error', err);
    res.status(500).json({ error: 'تعذّر إضافة التفاعل' });
  }
});

module.exports = router;
