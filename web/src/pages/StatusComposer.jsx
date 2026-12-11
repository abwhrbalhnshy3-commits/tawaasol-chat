import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, X } from 'lucide-react';
import { api } from '../lib/api';
import { STATUS_BACKGROUNDS } from './StatusViewer';
import PageHeader from '../components/PageHeader';

const BACKGROUNDS = Object.keys(STATUS_BACKGROUNDS);

export default function StatusComposer() {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [bg, setBg] = useState('sunset');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const publish = async () => {
    if (!text.trim()) {
      setError('اكتب نص التحديث أولاً');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api('/status', { method: 'POST', body: { text: text.trim(), bg } });
      navigate('/updates', { replace: true });
    } catch (err) {
      setError(err.message || 'تعذّر نشر التحديث');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app-frame">
      <PageHeader
        title="تحديث الحالة"
        subtitle="يختفي تلقائياً بعد ٢٤ ساعة"
        right={
          <button
            type="button"
            onClick={publish}
            disabled={busy}
            className="flex h-10 items-center gap-1.5 rounded-full bg-white/20 px-4 text-[12.5px] font-bold transition active:scale-95 disabled:opacity-60"
          >
            <Send size={15} />
            نشر
          </button>
        }
      />

      <main className="flex-1 overflow-y-auto p-4">
        <div
          className="flex min-h-[280px] items-center justify-center rounded-3xl p-6 shadow-soft"
          style={{ background: STATUS_BACKGROUNDS[bg] }}
        >
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value.slice(0, 700))}
            placeholder="اكتب حالتك هنا…"
            rows={5}
            className="w-full resize-none bg-transparent text-center text-[22px] font-bold leading-relaxed text-white outline-none placeholder:text-white/60"
          />
        </div>

        <div className="mt-4 flex items-center justify-between px-1">
          <span className="text-[11.5px] font-semibold text-muted">لون الخلفية</span>
          <span className="text-[11px] text-muted">{text.length}/700</span>
        </div>
        <div className="mt-2 flex gap-2.5">
          {BACKGROUNDS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setBg(key)}
              className={`h-10 w-10 rounded-full transition ${bg === key ? 'ring-2 ring-accent ring-offset-2 ring-offset-bg' : ''}`}
              style={{ background: STATUS_BACKGROUNDS[key] }}
              aria-label={key}
            />
          ))}
        </div>

        {error ? <div className="mt-4 rounded-xl bg-red-500/10 px-3 py-2 text-[12.5px] font-semibold text-red-500">{error}</div> : null}

        <div className="mt-5 rounded-2xl border border-line bg-surface p-4 text-[12px] leading-relaxed text-muted">
          يمكن لجهات اتصالك مشاهدة تحديثك حتى ٢٤ ساعة. يمكنك حذفه في أي وقت من شاشة التحديثات.
        </div>

        <button
          type="button"
          onClick={() => navigate('/updates')}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-2 text-[12.5px] font-semibold text-muted"
        >
          <X size={15} />
          إلغاء
        </button>
      </main>
    </div>
  );
}
