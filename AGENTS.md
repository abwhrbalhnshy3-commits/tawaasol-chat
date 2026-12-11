# تعليمات وكلاء العمل على هذا المستودع

## ما يعمل فعلياً

- `server/` هو خادم التطبيق الحقيقي (Express + Socket.IO + MongoDB). يبدأ عبر
  `docker-compose.base44.yml` مع `node --watch`.
- `web/` هو واجهة التطبيق (React + Vite + Tailwind) وتُخدَم على المنفذ 3000.
- `android/` و `mobile/` و `server.js` و `models/` في الجذر بقايا هيكل قديم
  (بدون Gradle أو package.json) ولا تُبنى ولا تُشغَّل هنا. لا تعتمد عليها.

## تشغيل وفحص

```bash
docker compose -f docker-compose.base44.yml up -d --build
docker compose -f docker-compose.base44.yml ps
curl -s http://localhost:4000/api/health
```

- بيانات تجريبية تُنشأ مرة واحدة عبر خدمة `seed` (الحساب: 0500000000 / 123456).
  الـ seed يتوقف تلقائياً إذا كان المستخدم موجوداً، لذلك لا يعيد الكتابة فوق التعديلات.
- ترتيب الإقلاع: mongo → seed → api → web. أي تعديل على `server/` يُعاد تحميله
  تلقائياً؛ تعديل `web/` يظهر فوراً عبر Vite.
- الملفات المرفوعة تُحفظ في حجم `uploads` وتُخدَم من `/uploads` عبر API.

## ملاحظات غير بديهية

- المتغيرات السرية تصل من `/run/base44/app.env` (آخر `env_file`)، وملف
  `.env.base44-defaults` يحتوي قيماً افتراضية للتطوير فقط. لا تضع أي سر حقيقي في
  `environment:` داخل compose لأنه سيتغلب على لوحة الأسرار.
- WebSocket يمر عبر وكيل Vite في `web/vite.config.js` (‏`/socket.io` → `api:4000`).
- المصادقة عبر JWT في `Authorization: Bearer` (يُخزَّن في localStorage).
- المساعد يعمل محلياً بدون مفاتيح؛ إن وُجد `AI_API_KEY` يستخدم مزوداً متوافقاً مع OpenAI.
- `web/vite.config.js` يوسّع `allowedHosts` فقط عندما `BASE44_PREVIEW_MODE=1`،
  اعتماداً على `BASE44_SANDBOX_HOST_DOMAIN`.

## التحقق اليدوي السريع

1. افتح `/` وسجّل الدخول بالحساب التجريبي.
2. افتح محادثة، أرسل رسالة (تظهر فوراً وتُحفظ بعد التحديث).
3. جرّب `/assistant`، `/settings/appearance` (الوضع الداكن)، و`/updates`.
