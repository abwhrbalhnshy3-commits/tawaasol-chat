import { Check, Moon, Smartphone, Sun } from 'lucide-react';
import { useUI } from '../context/UIContext';
import PageHeader from '../components/PageHeader';

const THEMES = [
  { key: 'light', label: 'فاتح', icon: Sun },
  { key: 'dark', label: 'داكن', icon: Moon },
  { key: 'system', label: 'تلقائي', icon: Smartphone },
];

const ACCENTS = [
  { key: 'emerald', label: 'أخضر', color: '#00a884' },
  { key: 'violet', label: 'بنفسجي', color: '#7c5cff' },
  { key: 'blue', label: 'أزرق', color: '#0ea5e9' },
  { key: 'rose', label: 'وردي', color: '#f43f5e' },
];

const WALLPAPERS = [
  { key: 'pattern', label: 'نقشة', style: { background: '#efeae2', backgroundImage: 'radial-gradient(circle at 25% 25%, #00a88433 0 1.5px, transparent 2px)', backgroundSize: '12px 12px' } },
  { key: 'plain', label: 'سادة', style: { background: '#efeae2' } },
  { key: 'dunes', label: 'كثبان', style: { background: 'linear-gradient(160deg,#e8f6ee,#f6efe1)' } },
  { key: 'night', label: 'ليلي', style: { background: 'linear-gradient(160deg,#0b1c2c,#122436)' } },
];

const SIZES = [
  { key: 'sm', label: 'صغير' },
  { key: 'md', label: 'عادي' },
  { key: 'lg', label: 'كبير' },
];

export default function Appearance() {
  const { theme, accent, wallpaper, size, update } = useUI();

  return (
    <div className="app-frame">
      <PageHeader title="المظهر" subtitle="خصّص شكل التطبيق كما تحب" />
      <main className="flex-1 overflow-y-auto bg-surface p-4">
        <div className="section-title mb-1.5">الوضع</div>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => update({ theme: item.key })}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 transition ${
                theme === item.key ? 'border-accent bg-accent/5' : 'border-line bg-surface2/40'
              }`}
            >
              <item.icon size={20} className={theme === item.key ? 'text-accent' : 'text-muted'} />
              <span className={`text-[12px] font-bold ${theme === item.key ? 'text-accent' : ''}`}>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="section-title mb-1.5 mt-6">اللون الأساسي</div>
        <div className="flex items-center gap-3">
          {ACCENTS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => update({ accent: item.key })}
              className="flex flex-col items-center gap-1"
              aria-label={item.label}
            >
              <span
                className="flex h-11 w-11 items-center justify-center rounded-full text-white shadow-sm transition"
                style={{ background: item.color, outline: accent === item.key ? '2px solid ' + item.color : 'none', outlineOffset: '3px' }}
              >
                {accent === item.key ? <Check size={18} strokeWidth={3} /> : null}
              </span>
              <span className="text-[10.5px] font-semibold text-muted">{item.label}</span>
            </button>
          ))}
        </div>

        <div className="section-title mb-1.5 mt-6">خلفية المحادثة</div>
        <div className="grid grid-cols-4 gap-2">
          {WALLPAPERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => update({ wallpaper: item.key })}
              className={`overflow-hidden rounded-xl border-2 transition ${wallpaper === item.key ? 'border-accent' : 'border-line'}`}
            >
              <div className="h-14 w-full" style={item.style} />
              <div className={`py-1 text-[10.5px] font-bold ${wallpaper === item.key ? 'text-accent' : 'text-muted'}`}>{item.label}</div>
            </button>
          ))}
        </div>

        <div className="section-title mb-1.5 mt-6">حجم خط الرسائل</div>
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-surface2 p-1">
          {SIZES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => update({ size: item.key })}
              className={`rounded-xl py-2 text-[12.5px] font-bold transition ${
                size === item.key ? 'bg-surface text-accent shadow-sm' : 'text-muted'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-line bg-surface2/60 p-4">
          <div className="section-title mb-2">معاينة</div>
          <div className="space-y-1.5">
            <div className="flex justify-start">
              <div className="bubble bubble-their">أهلاً! كيف الشكل الآن؟</div>
            </div>
            <div className="flex justify-end">
              <div className="bubble bubble-mine">يبدو رائعاً ✨</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
