import { Link } from 'react-router-dom';
import { MessageSquare, Palette, Sparkles, Type } from 'lucide-react';
import { useUI } from '../context/UIContext';
import PageHeader from '../components/PageHeader';
import Toggle from '../components/Toggle';

const SIZES = [
  { key: 'sm', label: 'صغير' },
  { key: 'md', label: 'عادي' },
  { key: 'lg', label: 'كبير' },
];

export default function ChatSettings() {
  const { notifications, updateNotifications, size, update } = useUI();

  return (
    <div className="app-frame">
      <PageHeader title="إعدادات المحادثات" subtitle="تجربة القراءة والكتابة" />
      <main className="flex-1 overflow-y-auto bg-surface p-4">
        <div className="card divide-y divide-line/60 overflow-hidden">
          <div className="flex items-start gap-3 px-4 py-3.5">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface2 text-accent">
              <MessageSquare size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-semibold">معاينة الرسائل</div>
              <div className="mt-0.5 text-[11.5px] leading-relaxed text-muted">إظهار نص الرسالة في الإشعارات.</div>
            </div>
            <Toggle checked={notifications.preview} onChange={(value) => updateNotifications({ preview: value })} label="معاينة الرسائل" />
          </div>

          <div className="px-4 py-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface2 text-accent">
                <Type size={18} />
              </span>
              <div className="flex-1">
                <div className="text-[14px] font-semibold">حجم خط الرسائل</div>
                <div className="mt-0.5 text-[11.5px] text-muted">يُطبَّق فوراً على كل المحادثات.</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-surface2 p-1">
              {SIZES.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => update({ size: item.key })}
                  className={`rounded-xl py-1.5 text-[12px] font-bold transition ${
                    size === item.key ? 'bg-surface text-accent shadow-sm' : 'text-muted'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <Link
          to="/settings/appearance"
          className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-surface2/50 px-4 py-3.5 transition active:scale-[0.99]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface text-accent">
            <Palette size={18} />
          </span>
          <span className="flex-1">
            <span className="block text-[14px] font-semibold">الخلفية والألوان</span>
            <span className="block text-[11.5px] text-muted">غيّر خلفية المحادثة واللون الأساسي</span>
          </span>
        </Link>

        <Link
          to="/assistant"
          className="mt-3 flex items-center gap-3 rounded-2xl border border-line bg-surface2/50 px-4 py-3.5 transition active:scale-[0.99]"
        >
          <span className="brand-gradient flex h-9 w-9 items-center justify-center rounded-xl">
            <Sparkles size={18} />
          </span>
          <span className="flex-1">
            <span className="block text-[14px] font-semibold">المساعد الذكي</span>
            <span className="block text-[11.5px] text-muted">اكتب رسائل أفضل بمساعدة الذكاء الاصطناعي</span>
          </span>
        </Link>

        <div className="mt-4 rounded-2xl border border-line bg-surface2/60 p-4 text-[12px] leading-relaxed text-muted">
          الرسائل تُنقل عبر اتصال مشفّر (HTTPS)، وتُحفظ في قاعدة بيانات التطبيق. لا تشارك معلومات حساسة مع أشخاص لا تثق بهم.
        </div>
      </main>
    </div>
  );
}
