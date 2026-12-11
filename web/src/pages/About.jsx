import { Link } from 'react-router-dom';
import { ChevronLeft, Sparkles } from 'lucide-react';
import Logo from '../components/Logo';
import PageHeader from '../components/PageHeader';

const FEATURES = [
  'رسائل فورية مع مؤشرات كتابة وقراءة',
  'محادثات فردية ومجموعات',
  'صور ورسائل صوتية ومرفقات',
  'تحديثات حالة تختفي بعد ٢٤ ساعة',
  'مكالمات صوتية ومرئية',
  'مساعد ذكي للكتابة والتلخيص',
  'إعدادات خصوصية ومظهر كاملة',
];

export default function About() {
  return (
    <div className="app-frame">
      <PageHeader title="حول التطبيق" subtitle="تواصل — دردشة ومكالمات" />
      <main className="flex-1 overflow-y-auto bg-surface p-5">
        <div className="flex flex-col items-center text-center">
          <Logo size={88} className="rounded-[28px] shadow-soft" />
          <h2 className="mt-4 text-[22px] font-extrabold">تواصل</h2>
          <p className="mt-1 text-[12px] text-muted">الإصدار ١.٠.٠</p>
          <p className="mt-3 max-w-[300px] text-[12.5px] leading-relaxed text-muted">
            تطبيق دردشة عربي سريع وأنيق، يجمع الرسائل والمكالمات والتحديثات والمساعد الذكي في تجربة واحدة.
          </p>
        </div>

        <div className="mt-6 card p-4">
          <div className="section-title mb-2">الميزات</div>
          <ul className="space-y-2">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-[12.5px] leading-relaxed">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <Link
          to="/assistant"
          className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-surface2/50 px-4 py-3.5"
        >
          <span className="brand-gradient flex h-10 w-10 items-center justify-center rounded-full">
            <Sparkles size={18} />
          </span>
          <span className="flex-1">
            <span className="block text-[13.5px] font-bold">جرّب المساعد الذكي</span>
            <span className="block text-[11.5px] text-muted">اسأل، لخّص، واكتب رسائل</span>
          </span>
          <ChevronLeft size={17} className="text-muted" />
        </Link>

        <p className="mt-8 text-center text-[11px] text-muted">صُنع بحب 🤍 — تواصل ٢٠٢٦</p>
      </main>
    </div>
  );
}
