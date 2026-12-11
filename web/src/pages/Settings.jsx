import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  Info,
  Lock,
  LogOut,
  MessageSquare,
  Palette,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BottomNav from '../components/BottomNav';
import Avatar from '../components/Avatar';
import { Sheet, SheetItem } from '../components/Sheet';

function Row({ icon: Icon, label, hint, onClick, danger = false, accent = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-4 py-3 text-start transition hover:bg-surface2/70 active:bg-surface2 ${
        danger ? 'text-red-500' : ''
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          danger ? 'bg-red-500/10 text-red-500' : accent ? 'brand-gradient text-[color:var(--accent-ink)]' : 'bg-surface2 text-accent'
        }`}
      >
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold">{label}</span>
        {hint ? <span className="block truncate text-[11px] text-muted">{hint}</span> : null}
      </span>
      {!danger ? <ChevronLeft size={17} className="shrink-0 text-muted" /> : null}
    </button>
  );
}

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutOpen, setLogoutOpen] = useState(false);

  return (
    <div className="app-frame">
      <header className="header-gradient px-4 pb-16 pt-4">
        <h1 className="text-[22px] font-extrabold">الإعدادات</h1>
      </header>

      <main className="-mt-12 flex-1 overflow-y-auto px-4 pb-6">
        <button
          type="button"
          onClick={() => navigate('/settings/profile')}
          className="card flex w-full items-center gap-3.5 p-4 text-start shadow-soft transition active:scale-[0.99]"
        >
          <Avatar user={user} size={64} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[17px] font-extrabold">{user.name}</div>
            <div className="truncate text-[12px] text-muted">{user.about || 'متاح'}</div>
            <div className="mt-0.5 truncate text-[11px] text-muted" dir="ltr">
              {user.phone}
            </div>
          </div>
          <ChevronLeft size={18} className="text-muted" />
        </button>

        <div className="section-title mb-1.5 mt-5">الحساب</div>
        <div className="card divide-y divide-line/60 overflow-hidden">
          <Row icon={User} label="الملف الشخصي" hint="الاسم، النبذة، الصورة" onClick={() => navigate('/settings/profile')} />
          <Row icon={Lock} label="الخصوصية" hint="آخر ظهور، إشعارات القراءة" onClick={() => navigate('/settings/privacy')} />
          <Row icon={Bell} label="الإشعارات" hint="تنبيهات الرسائل والمعاينة" onClick={() => navigate('/settings/notifications')} />
        </div>

        <div className="section-title mb-1.5 mt-5">التفضيلات</div>
        <div className="card divide-y divide-line/60 overflow-hidden">
          <Row icon={Palette} label="المظهر" hint="الوضع، اللون، الخلفية، حجم الخط" onClick={() => navigate('/settings/appearance')} />
          <Row icon={MessageSquare} label="إعدادات المحادثات" hint="معاينة الرسائل وحجم الخط" onClick={() => navigate('/settings/chat')} />
        </div>

        <div className="section-title mb-1.5 mt-5">الذكاء الاصطناعي</div>
        <div className="card divide-y divide-line/60 overflow-hidden">
          <Row icon={Sparkles} accent label="المساعد الذكي" hint="اكتب، لخّص، واحصل على أفكار" onClick={() => navigate('/assistant')} />
        </div>

        <div className="section-title mb-1.5 mt-5">أخرى</div>
        <div className="card divide-y divide-line/60 overflow-hidden">
          <Row icon={Info} label="حول التطبيق" hint="الإصدار والميزات" onClick={() => navigate('/settings/about')} />
          <Row icon={LogOut} label="تسجيل الخروج" danger onClick={() => setLogoutOpen(true)} />
        </div>

        <p className="mt-6 text-center text-[11px] text-muted">تواصل • الإصدار ١.٠.٠</p>
        <p className="mt-1 text-center text-[10.5px] text-muted">صُنع بحب 🤍</p>
      </main>

      <BottomNav />

      <Sheet open={logoutOpen} onClose={() => setLogoutOpen(false)} title="تسجيل الخروج">
        <div className="px-3 pb-2 text-center text-[12.5px] leading-relaxed text-muted">
          سيتم إنهاء الجلسة على هذا الجهاز. رسائلك ومحادثاتك ستبقى محفوظة.
        </div>
        <SheetItem
          icon={LogOut}
          label="تأكيد تسجيل الخروج"
          danger
          onClick={() => {
            setLogoutOpen(false);
            logout();
            navigate('/login', { replace: true });
          }}
        />
        <SheetItem icon={ChevronLeft} label="إلغاء" onClick={() => setLogoutOpen(false)} />
      </Sheet>
    </div>
  );
}
