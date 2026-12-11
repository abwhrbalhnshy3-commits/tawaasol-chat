// المساعد الذكي: محرك محلي يعمل دائماً، مع دعم مزوّد خارجي اختياري عبر AI_API_KEY
const SYSTEM_PROMPT =
  'أنت "مساعد تواصل"، مساعد ذكي ودود داخل تطبيق مراسلة عربي اسمه تواصل. أجب بالعربية الفصحى المبسطة وبإيجاز (٢-٤ أسطر). ساعد المستخدم في صياغة الرسائل وتلخيص النصوص والأفكار وتنظيم المهام. لا تدّعي تنفيذ إجراءات داخل التطبيق.';

const SUGGESTIONS = [
  'اكتب رسالة اعتذار مهذبة',
  'لخّص لي هذا النص',
  'أفكار لمحادثة مع صديق',
  'ما هو الوقت الآن؟',
];

function normalize(text) {
  return String(text || '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();
}

function evaluateMath(expression) {
  const src = expression
    .replace(/[×xX]/g, '*')
    .replace(/÷/g, '/')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d+\-*/^().%\s]/g, '');
  if (!/\d/.test(src)) return null;

  let pos = 0;
  const tokens = src.match(/\d+(\.\d+)?|[+\-*/^%()]/g) || [];

  function peek() {
    return tokens[pos];
  }
  function next() {
    return tokens[pos++];
  }
  function parsePrimary() {
    const token = next();
    if (token === undefined) throw new Error('bad');
    if (token === '(') {
      const value = parseExpression();
      if (next() !== ')') throw new Error('bad');
      return value;
    }
    if (token === '-') return -parsePrimary();
    if (token === '+') return parsePrimary();
    const num = Number(token);
    if (Number.isNaN(num)) throw new Error('bad');
    return num;
  }
  function parsePower() {
    const base = parsePrimary();
    if (peek() === '^') {
      next();
      return Math.pow(base, parsePower());
    }
    return base;
  }
  function parseTerm() {
    let value = parsePower();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = next();
      const rhs = parsePower();
      if (op === '*') value *= rhs;
      else if (op === '/') value /= rhs;
      else value %= rhs;
    }
    return value;
  }
  function parseExpression() {
    let value = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = next();
      const rhs = parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
    }
    return value;
  }

  try {
    const result = parseExpression();
    if (pos !== tokens.length || !Number.isFinite(result)) return null;
    const rounded = Math.round(result * 100000) / 100000;
    return rounded;
  } catch (err) {
    return null;
  }
}

function summarize(text) {
  const clean = text.replace(/\s+/g, ' ').trim();
  const sentences = clean.split(/(?<=[.!؟?؛])\s+/).filter((s) => s.length > 12);
  if (sentences.length <= 2) {
    return `النص قصير بالفعل، لكن أهم ما فيه:\n«${clean.slice(0, 220)}${clean.length > 220 ? '…' : ''}»`;
  }
  const stop = new Set(['من', 'في', 'على', 'إلى', 'عن', 'أن', 'إن', 'هذا', 'هذه', 'التي', 'الذي', 'مع', 'كما', 'قد', 'لا', 'ما', 'هو', 'هي', 'ثم', 'كل', 'بعد', 'قبل', 'بين', 'أو', 'و']);
  const freq = new Map();
  clean
    .split(/[\s،,.!؟?؛:]+/)
    .filter((w) => w.length > 2 && !stop.has(w))
    .forEach((w) => freq.set(w, (freq.get(w) || 0) + 1));
  const scored = sentences.map((sentence, index) => {
    const words = sentence.split(/\s+/);
    const score = words.reduce((sum, w) => sum + (freq.get(w) || 0), 0) / Math.sqrt(words.length || 1);
    return { sentence, index, score };
  });
  const top = scored.sort((a, b) => b.score - a.score).slice(0, 3).sort((a, b) => a.index - b.index);
  return `الخلاصة في نقاط:\n${top.map((t) => `• ${t.sentence}`).join('\n')}`;
}

function draftMessage(text) {
  if (/اعتذار|اسف|آسف/.test(text)) {
    return 'جرّب هذه الصياغة:\n\n«أعتذر منك بصدق عن ما حدث، لم يكن قصدي إزعاجك. أقدّر وجودك كثيراً وأتمنى أن تسامحني.»\n\nأو نسخة أقصر:\n«آسف على التقصير، وأتمنى ننسى الموضوع ونكمل يومنا بخير 🙏»';
  }
  if (/تهنئة|مبروك|نجاح/.test(text)) {
    return 'جرّب هذه الصياغة:\n\n«ألف مبروك! 🎉 تستحق هذا النجاح بجهدك وإخلاصك. أتمنى لك المزيد من التوفيق.»';
  }
  if (/دعوة|عزيمة|مناسبة/.test(text)) {
    return 'جرّب هذه الصياغة:\n\n«يسعدني دعوتك لمناسبة صغيرة عندنا يوم الخميس الساعة ٨ مساءً. وجودك سيكمل الفرحة، وأهلاً وسهلاً بك.»';
  }
  if (/عمل|اجتماع|مدير|شركة/.test(text)) {
    return 'جرّب هذه الصياغة:\n\n«السلام عليكم، أود تأكيد موعد الاجتماع يوم الأربعاء الساعة ١٠ صباحاً، وسأكون جاهزاً بكل المستندات المطلوبة. شكراً لكم.»';
  }
  if (/شكر|امتنان/.test(text)) {
    return 'جرّب هذه الصياغة:\n\n«شكراً من القلب على دعمك ووقفتك معي، كلماتك تعني لي الكثير 🤍»';
  }
  return 'جرّب هذه الصياغة:\n\n«السلام عليكم، أتمنى أن تكون بخير. أردت فقط الاطمئنان عليك ومعرفة إن كان لديك وقت لمحادثة قصيرة.»\n\nأخبرني بموضوع الرسالة (اعتذار، تهنئة، دعوة، عمل…) وسأخصّصها لك.';
}

function ideas(text) {
  return [
    '💡 أفكار لمحادثة ممتعة:',
    '• اسأله عن أجمل شيء حصل معه هذا الأسبوع.',
    '• شاركه صورة أو ذكرى قديمة بينكما.',
    '• اقترح نشاطاً بسيطاً: قهوة، مشي، أو فيلم.',
    '• أخبره بشيء تعلمته مؤخراً وسله عن رأيه.',
  ].join('\n');
}

function localReply(message, history) {
  const text = String(message || '').trim();
  const n = normalize(text);
  const math = evaluateMath(text);
  if (math !== null) return { reply: `الناتج: ${math}`, suggestions: ['احسب ٢٠٪ من ٤٥٠', 'اكتب رسالة اعتذار'] };

  if (/(كم الساعه|الوقت|الساعه الان)/.test(n)) {
    const time = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' }).format(new Date());
    return { reply: `الساعة الآن ${time} بتوقيت جهازك.`, suggestions: SUGGESTIONS };
  }
  if (/(التاريخ|تاريخ اليوم|كم اليوم)/.test(n)) {
    const date = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
    return { reply: `اليوم ${date}.`, suggestions: SUGGESTIONS };
  }
  if (/(لخص|تلخيص|ملخص)/.test(n)) {
    const body = text.replace(/^(لخص|لخّص|تلخيص|ملخص)\s*(لي)?\s*/i, '');
    if (body.length < 40) {
      return { reply: 'أرسل لي النص الذي تريد تلخيصه في رسالة واحدة وسأختصره لك في نقاط.', suggestions: ['لخّص هذا النص: ...'] };
    }
    return { reply: summarize(body), suggestions: ['أعد صياغته بأسلوب أبسط', 'حوّله إلى رسالة قصيرة'] };
  }
  if (/(اكتب|صياغه|صيغة|رساله)/.test(n)) {
    return { reply: draftMessage(n), suggestions: ['اكتب رسالة تهنئة', 'اكتب رسالة عمل رسمية'] };
  }
  if (/(افكار|اقترح|اقتراح)/.test(n)) return { reply: ideas(n), suggestions: SUGGESTIONS };
  if (/(السلام|مرحبا|هلا|اهلا|صباح|مساء)/.test(n)) {
    return {
      reply: 'أهلاً بك! 👋 أنا مساعد تواصل. أستطيع صياغة الرسائل، تلخيص النصوص، حل العمليات الحسابية، واقتراح أفكار للمحادثة. كيف أساعدك؟',
      suggestions: SUGGESTIONS,
    };
  }
  if (/(من انت|من أنت|اسمك|ماذا تستطيع|مساعده|مساعدة)/.test(n)) {
    return {
      reply: 'أنا مساعد تواصل الذكي 🤖 — أعمل داخل التطبيق وأستطيع:\n• صياغة رسائل (اعتذار، تهنئة، دعوة، عمل)\n• تلخيص نصوص طويلة\n• حل العمليات الحسابية\n• اقتراح أفكار للمحادثة',
      suggestions: SUGGESTIONS,
    };
  }
  if (/(شكرا|شكراً|مشكور)/.test(n)) {
    return { reply: 'على الرحب والسعة 🤍 أنا هنا دائماً عندما تحتاجني.', suggestions: SUGGESTIONS };
  }
  if (text.length > 220) {
    return { reply: summarize(text), suggestions: ['أعد صياغته بأسلوب أبسط'] };
  }

  const topic = text.replace(/\s+/g, ' ').slice(0, 80);
  const lastUser = (history || []).filter((h) => h.role === 'user').slice(-1)[0];
  const followUp = lastUser && normalize(lastUser.content).includes(normalize(topic)) ? '' : '';
  return {
    reply:
      `فهمت أنك تتحدث عن «${topic}».${followUp}\n\nأستطيع مساعدتك في صياغة رسالة حول هذا الموضوع، أو تلخيصه، أو اقتراح نقاط للنقاش. ماذا تفضّل؟`,
    suggestions: ['اكتب رسالة عن هذا الموضوع', 'اقترح نقاطاً للنقاش', 'لخّص ما قلته'],
  };
}

async function externalReply(message, history) {
  const base = process.env.AI_BASE_URL || 'https://api.openai.com/v1';
  const model = process.env.AI_MODEL || 'gpt-4o-mini';
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...(history || []).slice(-10).map((h) => ({ role: h.role === 'assistant' ? 'assistant' : 'user', content: String(h.content).slice(0, 2000) })),
    { role: 'user', content: message },
  ];
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.AI_API_KEY}` },
    body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 400 }),
  });
  if (!res.ok) throw new Error(`AI provider error ${res.status}`);
  const data = await res.json();
  const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!reply) throw new Error('AI provider returned empty response');
  return reply.trim();
}

async function assistantReply(message, history) {
  if (process.env.AI_API_KEY) {
    try {
      const reply = await externalReply(message, history);
      return { reply, suggestions: SUGGESTIONS, provider: 'ai' };
    } catch (err) {
      console.warn('assistant provider failed, using local engine:', err.message);
    }
  }
  return { ...localReply(message, history), provider: 'local' };
}

module.exports = { assistantReply };
