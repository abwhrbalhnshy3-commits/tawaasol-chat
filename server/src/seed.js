const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { User, Chat, Message, Status, CallLog } = require('./models');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://mongo:27017/tawasol';
const ago = (minutes) => new Date(Date.now() - minutes * 60 * 1000);

async function main() {
  await mongoose.connect(MONGO_URI);

  const existing = await User.findOne({ phone: '0500000000' });
  if (existing) {
    console.log('البيانات التجريبية موجودة مسبقاً — لا حاجة للتهيئة');
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await bcrypt.hash('123456', 10);
  const makeUser = (name, phone, about) => User.create({ name, phone, passwordHash, about, lastSeen: ago(3) });

  const me = await makeUser('سالم العتيبي', '0500000000', 'أعمل على أشياء جميلة ✨');
  const ahmed = await makeUser('أحمد الشمري', '0551112233', 'متاح دائماً للعمل الجماعي');
  const sara = await makeUser('سارة القحطاني', '0532223344', 'قهوة، كتب، وموسيقى ☕');
  const mohammed = await makeUser('محمد الحربي', '0563334455', 'مطوّر برمجيات 💻');
  const noura = await makeUser('نورة العلي', '0544445566', 'أحب التصميم والتصوير 📷');
  const khaled = await makeUser('خالد الدوسري', '0575556677', 'رياضة كل صباح 🏃');

  const createChat = async ({ type, name, members, createdBy = me, pinnedBy = [], mutedBy = [] }) => {
    return Chat.create({ type, name, members: members.map((u) => u._id), createdBy: createdBy._id, admins: [createdBy._id], pinnedBy, mutedBy, lastMessageAt: ago(5000) });
  };

  const addMessage = async (chat, sender, text, minutes, { readers, type = 'text' } = {}) => {
    const memberIds = chat.members.map(String);
    const readBy = readers ? readers.map((u) => u._id) : memberIds;
    const message = await Message.create({
      chatId: chat._id,
      senderId: sender._id,
      senderName: sender.name,
      type,
      text,
      readBy,
      createdAt: ago(minutes),
    });
    if (!chat.lastMessageAt || message.createdAt > chat.lastMessageAt) {
      chat.lastMessageAt = message.createdAt;
      await chat.save();
    }
    return message;
  };

  // أحمد
  const chatAhmed = await createChat({ type: 'direct', members: [me, ahmed] });
  await addMessage(chatAhmed, ahmed, 'السلام عليكم سالم، كيف حالك؟', 240);
  await addMessage(chatAhmed, me, 'وعليكم السلام ورحمة الله، بخير الحمد لله. أنت كيف حالك؟', 238);
  await addMessage(chatAhmed, ahmed, 'بخير يا الغالي. هل جهزت عرض الاجتماع بكرة؟', 235);
  await addMessage(chatAhmed, me, 'نعم، جهزته بالكامل ✅ سأرسله لك الليلة', 230);
  await addMessage(chatAhmed, ahmed, 'ممتاز! لا تنسَ موعد التسليم يوم الخميس', 12, { readers: [ahmed] });
  await addMessage(chatAhmed, ahmed, 'وإذا احتجت أي مساعدة أنا موجود 🙌', 9, { readers: [ahmed] });

  // سارة
  const chatSara = await createChat({ type: 'direct', members: [me, sara] });
  await addMessage(chatSara, sara, 'صباح الخير ☀️', 180);
  await addMessage(chatSara, me, 'صباح النور والسرور', 178);
  await addMessage(chatSara, sara, 'هل نلتقي اليوم في المقهى؟', 175);
  await addMessage(chatSara, me, 'أكيد، الساعة ٧ مساءً؟', 170);
  await addMessage(chatSara, sara, 'تمام، أراك هناك 👋', 40, { readers: [sara] });

  // محمد
  const chatMohammed = await createChat({ type: 'direct', members: [me, mohammed] });
  await addMessage(chatMohammed, mohammed, 'وصلني البريد، سأراجعه اليوم بإذن الله', 1460);
  await addMessage(chatMohammed, me, 'أرسلت لك الملف على البريد، راجعه وأخبرني', 1440);

  // نورة
  const chatNoura = await createChat({ type: 'direct', members: [me, noura] });
  await addMessage(chatNoura, noura, 'مبروك على المشروع الجديد 🎉', 1500);
  await addMessage(chatNoura, me, 'الله يبارك فيك، شكراً لدعمك 🤍', 1499);

  // خالد
  const chatKhaled = await createChat({ type: 'direct', members: [me, khaled] });
  await addMessage(chatKhaled, khaled, 'تم تحديث الملف، راجعه من فضلك', 300, { readers: [khaled] });

  // مجموعة العائلة
  const chatFamily = await createChat({ type: 'group', name: 'العائلة', members: [me, sara, noura], pinnedBy: [me._id] });
  await addMessage(chatFamily, sara, 'أنشأت سارة المجموعة', 6000, { type: 'system' });
  await addMessage(chatFamily, sara, 'العشاء عند أمي يوم الجمعة، من يحضر؟', 600);
  await addMessage(chatFamily, noura, 'أنا حاضرة 🙋‍♀️', 598);
  await addMessage(chatFamily, sara, 'لا تنسوا تجيبون الحلى 😄', 95, { readers: [sara] });

  // فريق العمل
  const chatWork = await createChat({ type: 'group', name: 'فريق العمل', members: [me, mohammed, khaled], mutedBy: [me._id] });
  await addMessage(chatWork, mohammed, 'أنشأ محمد المجموعة', 5000, { type: 'system' });
  await addMessage(chatWork, mohammed, 'الاجتماع تأجل إلى ١١ صباحاً', 200);
  await addMessage(chatWork, khaled, 'شكراً على التنبيه', 198);
  await addMessage(chatWork, me, 'سأعدّل الجدول وأرسله للجميع', 120, { readers: [me, mohammed] });

  // التحديثات (الحالات)
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await Status.create({ userId: sara._id, text: 'يوم جميل ولطيف 🌿', bg: 'forest', createdAt: ago(60), expiresAt });
  await Status.create({ userId: ahmed._id, text: 'في الطريق إلى العمل 🚗', bg: 'ocean', createdAt: ago(120), expiresAt });
  await Status.create({ userId: noura._id, text: 'قهوة الصباح ☕', bg: 'sunset', createdAt: ago(30), expiresAt });
  await Status.create({ userId: me._id, text: 'جاهز ليوم جديد ✨', bg: 'violet', createdAt: ago(20), expiresAt });

  // سجل المكالمات
  await CallLog.create({ callerId: ahmed._id, calleeId: me._id, type: 'audio', status: 'answered', duration: 340, createdAt: ago(120) });
  await CallLog.create({ callerId: me._id, calleeId: sara._id, type: 'audio', status: 'missed', duration: 0, createdAt: ago(300) });
  await CallLog.create({ callerId: mohammed._id, calleeId: me._id, type: 'video', status: 'missed', duration: 0, createdAt: ago(1500) });
  await CallLog.create({ callerId: me._id, calleeId: khaled._id, type: 'audio', status: 'answered', duration: 75, createdAt: ago(1800) });

  console.log('تم إنشاء البيانات التجريبية بنجاح — الحساب التجريبي: 0500000000 / 123456');
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('فشل إنشاء البيانات التجريبية', err);
  try {
    await mongoose.disconnect();
  } catch (e) {
    /* ignore */
  }
  process.exit(1);
});
