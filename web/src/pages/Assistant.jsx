import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, PenLine, Send, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

const PROMPTS = [
  'اكتب رسالة اعتذار مهذبة',
  'أفكار لمحادثة مع صديق',
  'ما هو الوقت الآن؟',
  'ماذا تستطيع أن تفعل؟',
];

const CAPABILITIES = [
  { title: 'صياغة الرسائل', text: 'اعتذار، تهنئة، دعوة، أو عمل' },
  { title: 'تلخيص النصوص', text: 'حوّل نصاً طويلاً إلى نقاط' },
  { title: 'أفكار محادثة', text: 'اقتراحات تكسر الصمت' },
  { title: 'حسابات سريعة', text: 'عمليات رياضية فورية' },
];

export default function Assistant() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const storageKey = `tawasol.assistant.${user.id}`;
  const [messages, setMessages] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '[]');
    } catch (err) {
      return [];
    }
  });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-60)));
    } catch (err) {
      /* storage may be full */
    }
  }, [messages, storageKey]);

  useEffect(() => {
    const element = listRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, busy]);

  const send = async (raw) => {
    const text = (raw === undefined ? input : raw).trim();
    if (!text || busy) return;
    setInput('');
    const userMessage = { id: `u-${Date.now()}`, role: 'user', content: text };
    const history = [...messages, userMessage].map((message) => ({ role: message.role, content: message.content }));
    setMessages((prev) => [...prev, userMessage]);
    setBusy(true);
    try {
      const data = await api('/assistant', { method: 'POST', body: { message: text, history } });
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', content: data.reply, suggestions: data.suggestions || [] },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', content: 'تعذّر الوصول إلى المساعد الآن. حاول مرة أخرى.', error: true },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    setMessages([]);
    try {
      localStorage.removeItem(storageKey);
    } catch (err) {
      /* ignore */
    }
  };

  return (
    <div className="app-frame">
      <header className="header-gradient flex items-center gap-2 px-2 py-2.5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95 hover:bg-white/10"
          aria-label="رجوع"
        >
          <ArrowRight size={22} />
        </button>
        <div className="brand-gradient flex h-10 w-10 items-center justify-center rounded-full shadow">
          <Sparkles size={19} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-extrabold">مساعد تواصل</div>
          <div className="text-[11px] opacity-80">{busy ? 'يكتب الآن…' : 'جاهز للمساعدة • ذكي'}</div>
        </div>
        {messages.length ? (
          <button
            type="button"
            onClick={clear}
            className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95 hover:bg-white/10"
            aria-label="مسح المحادثة"
          >
            <Trash2 size={18} />
          </button>
        ) : null}
      </header>

      <main ref={listRef} className="flex-1 overflow-y-auto bg-bg px-3 py-4">
        {!messages.length ? (
          <div className="mx-auto max-w-[340px]">
            <div className="card p-5 text-center shadow-soft">
              <div className="brand-gradient mx-auto flex h-14 w-14 items-center justify-center rounded-2xl shadow">
                <Sparkles size={26} />
              </div>
              <h2 className="mt-3 text-[17px] font-extrabold">أهلاً {user.name.split(' ')[0]} 👋</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">
                أنا مساعدك داخل التطبيق. أستطيع صياغة الرسائل وتلخيص النصوص واقتراح الأفكار وإجراء الحسابات.
              </p>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {CAPABILITIES.map((item) => (
                <div key={item.title} className="rounded-2xl border border-line bg-surface p-3">
                  <div className="text-[12.5px] font-extrabold">{item.title}</div>
                  <div className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{item.text}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => send(prompt)}
                  className="rounded-full border border-accent/40 bg-accent/5 px-3 py-1.5 text-[11.5px] font-semibold text-accent transition active:scale-95"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((message) =>
              message.role === 'user' ? (
                <div key={message.id} className="flex justify-end">
                  <div className="brand-gradient max-w-[82%] rounded-2xl rounded-tl-md px-3.5 py-2.5 text-[13.5px] leading-relaxed shadow-sm">
                    <div className="whitespace-pre-wrap">{message.content}</div>
                  </div>
                </div>
              ) : (
                <div key={message.id} className="flex justify-start gap-2">
                  <div className="brand-gradient mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                    <Sparkles size={14} />
                  </div>
                  <div className="max-w-[84%]">
                    <div
                      className={`whitespace-pre-wrap rounded-2xl rounded-tr-md border px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                        message.error ? 'border-red-500/30 bg-red-500/5 text-red-500' : 'border-line bg-surface'
                      }`}
                    >
                      {message.content}
                    </div>
                    {message.suggestions && message.suggestions.length ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {message.suggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => send(suggestion)}
                            className="rounded-full border border-accent/40 bg-accent/5 px-3 py-1 text-[11px] font-semibold text-accent transition active:scale-95"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              )
            )}
            {busy ? (
              <div className="flex justify-start gap-2">
                <div className="brand-gradient mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                  <Sparkles size={14} />
                </div>
                <div className="flex items-center gap-1 rounded-2xl rounded-tr-md border border-line bg-surface px-4 py-3">
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
                </div>
              </div>
            ) : null}
          </div>
        )}
      </main>

      <div className="border-t border-line bg-surface px-2 pb-safe pt-2">
        <div className="flex items-end gap-1.5">
          <div className="flex flex-1 items-center gap-1 rounded-3xl border border-line bg-surface2 px-3 py-1">
            <PenLine size={17} className="mb-1 shrink-0 text-muted" />
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  send();
                }
              }}
              placeholder="اكتب سؤالك للمساعد…"
              className="w-full bg-transparent py-2 text-[14px] outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => send()}
            disabled={!input.trim() || busy}
            className="brand-gradient mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-md transition active:scale-95 disabled:opacity-50"
            aria-label="إرسال"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
