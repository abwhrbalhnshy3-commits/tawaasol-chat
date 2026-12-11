import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function PageHeader({ title, subtitle, right, onBack }) {
  const navigate = useNavigate();
  return (
    <header className="header-gradient sticky top-0 z-30 flex items-center gap-2 px-3 py-3 shadow-sm">
      <button
        type="button"
        onClick={() => (onBack ? onBack() : navigate(-1))}
        className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95 hover:bg-white/10"
        aria-label="رجوع"
      >
        <ArrowRight size={22} />
      </button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[17px] font-extrabold leading-tight">{title}</h1>
        {subtitle ? <p className="truncate text-[12px] font-medium opacity-80">{subtitle}</p> : null}
      </div>
      {right}
    </header>
  );
}
