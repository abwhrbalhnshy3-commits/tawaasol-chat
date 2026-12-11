import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Paperclip, Send, Smile, Trash2, X } from 'lucide-react';
import { clockDuration } from '../lib/time';

const EMOJIS = (
  '😀 😁 😂 🤣 😊 😍 🥰 😘 😎 🤔 😅 😢 😭 😡 👍 👎 👏 🙏 🤝 💪 ❤️ 🧡 💚 💙 💜 🤍 💔 ✨ 🔥 🎉 🎊 🌹 🌸 ☀️ 🌙 ⭐ ☕ 🍵 🍕 🍔 🍟 🍰 🎂 🚗 ✈️ 🏠 🎁 📱 💻 📷 🎵 ⚽ 🏆 📖 ✅ ❌ ⏰ 📌 💡 🙌 👌 🤲 😴 🤗 😇 🤩 😜 🤪 🥳 😏 🙃'
).split(' ');

export default function Composer({ onSend, onSendFile, onSendAudio, onTyping, replyTo, onCancelReply, placeholder = 'اكتب رسالة…' }) {
  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const inputRef = useRef(null);
  const fileRef = useRef(null);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const secondsRef = useRef(0);
  const timerRef = useRef(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (replyTo && inputRef.current) inputRef.current.focus();
  }, [replyTo]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 96)}px`;
  }, [text]);

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
      if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
    },
    []
  );

  const flashError = (message) => {
    setError(message);
    setTimeout(() => setError(''), 3200);
  };

  const submit = () => {
    const value = text.trim();
    if (!value) return;
    setText('');
    setEmojiOpen(false);
    onSend(value);
  };

  const pickFile = async (event) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      await onSendFile(file);
    } catch (err) {
      flashError(err.message || 'تعذّر إرسال الملف');
    } finally {
      setUploading(false);
    }
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      flashError('تسجيل الصوت غير مدعوم في هذا المتصفح');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      cancelledRef.current = false;
      secondsRef.current = 0;
      setSeconds(0);

      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = null;
        const recorded = secondsRef.current;
        setRecording(false);
        setSeconds(0);
        if (cancelledRef.current || recorded < 1) return;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setUploading(true);
        try {
          await onSendAudio(blob, recorded);
        } catch (err) {
          flashError(err.message || 'تعذّر إرسال الرسالة الصوتية');
        } finally {
          setUploading(false);
        }
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      timerRef.current = setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
      }, 1000);
    } catch (err) {
      flashError('تعذّر الوصول إلى الميكروفون. تأكد من الإذن.');
    }
  };

  const stopRecording = (cancelled) => {
    cancelledRef.current = cancelled;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
    else {
      setRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  if (recording) {
    return (
      <div className="border-t border-line bg-surface px-3 pb-safe pt-2">
        <div className="flex items-center gap-3 rounded-3xl bg-surface2 px-4 py-2.5">
          <span className="h-3 w-3 animate-pulse rounded-full bg-red-500" />
          <span className="font-mono text-[14px] font-bold text-red-500">{clockDuration(seconds)}</span>
          <span className="flex-1 text-[12.5px] text-muted">جارٍ التسجيل…</span>
          <button
            type="button"
            onClick={() => stopRecording(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/10 text-red-500"
            aria-label="إلغاء التسجيل"
          >
            <Trash2 size={19} />
          </button>
          <button
            type="button"
            onClick={() => stopRecording(false)}
            className="brand-gradient flex h-11 w-11 items-center justify-center rounded-full shadow"
            aria-label="إرسال الرسالة الصوتية"
          >
            <Send size={19} />
          </button>
        </div>
        <p className="pt-1.5 text-center text-[11px] text-muted">اضغط الإرسال لإرسال التسجيل</p>
      </div>
    );
  }

  return (
    <div className="border-t border-line bg-surface px-2 pb-safe pt-1.5">
      {replyTo ? (
        <div className="mx-1 mb-1.5 flex items-center gap-2 rounded-xl border-s-[3px] bg-surface2 px-3 py-2" style={{ borderColor: 'var(--accent)' }}>
          <div className="min-w-0 flex-1">
            <div className="text-[11.5px] font-extrabold text-accent">رد على {replyTo.name}</div>
            <div className="truncate text-[11.5px] text-muted">{replyTo.text || 'مرفق'}</div>
          </div>
          <button type="button" onClick={onCancelReply} className="rounded-full p-1 text-muted hover:bg-line" aria-label="إلغاء الرد">
            <X size={16} />
          </button>
        </div>
      ) : null}

      {error ? <div className="mx-2 mb-1.5 rounded-xl bg-red-500/10 px-3 py-1.5 text-[11.5px] font-semibold text-red-500">{error}</div> : null}

      {emojiOpen ? (
        <div className="mb-1.5 max-h-44 overflow-y-auto rounded-2xl border border-line bg-surface2 p-2">
          <div className="grid grid-cols-8 gap-1">
            {EMOJIS.map((emoji, index) => (
              <button
                key={`${emoji}-${index}`}
                type="button"
                onClick={() => setText((prev) => prev + emoji)}
                className="flex h-9 items-center justify-center rounded-lg text-xl transition hover:bg-surface active:scale-95"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex items-end gap-1.5">
        <button
          type="button"
          onClick={() => setEmojiOpen((open) => !open)}
          className={`mb-0.5 flex h-10 w-10 items-center justify-center rounded-full transition ${emojiOpen ? 'bg-accent/10 text-accent' : 'text-muted hover:bg-surface2'}`}
          aria-label="الرموز التعبيرية"
        >
          <Smile size={22} />
        </button>

        <div className="flex flex-1 items-end gap-1 rounded-3xl border border-line bg-surface2 px-3 py-1">
          <textarea
            ref={inputRef}
            rows={1}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              if (onTyping) onTyping();
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            placeholder={placeholder}
            className="max-h-24 flex-1 resize-none bg-transparent py-1.5 text-[14.5px] outline-none"
          />
          <button
            type="button"
            onClick={() => fileRef.current && fileRef.current.click()}
            className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-line"
            aria-label="إرفاق ملف"
          >
            {uploading ? <Loader2 size={19} className="animate-spin" /> : <Paperclip size={19} />}
          </button>
          <input ref={fileRef} type="file" accept="image/*,video/*" onChange={pickFile} className="hidden" />
        </div>

        {text.trim() ? (
          <button
            type="button"
            onClick={submit}
            disabled={uploading}
            className="brand-gradient mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-md transition active:scale-95 disabled:opacity-60"
            aria-label="إرسال"
          >
            <Send size={20} />
          </button>
        ) : (
          <button
            type="button"
            onClick={startRecording}
            disabled={uploading}
            className="mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent transition active:scale-95 disabled:opacity-60"
            aria-label="تسجيل رسالة صوتية"
          >
            <Mic size={21} />
          </button>
        )}
      </div>
    </div>
  );
}
