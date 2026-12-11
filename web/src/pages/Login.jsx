import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Phone, Sparkles, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(form.phone.trim(), form.password);
      else await register({ name: form.name.trim(), phone: form.phone.trim(), password: form.password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'تعذّر إكمال العملية');
    } finally {
      setBusy(false);
    }
  };

  const demoLogin = async () => {
    setError('');
    setBusy(true);
    try {
      await login('0500000000', '123456');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'تعذّر الدخول التجريبي');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app-frame">
      <div className="header-gradient relative overflow-hidden px-6 pb-24 pt-14 text-center">
        <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 right-0 h-48 w-48 rounded-full bg-white/10" />
        <div className="relative">
          <Logo size={82} className="mx-auto rounded-[26px] shadow-lg" />
          <h1 className="mt-4 text-[32px] font-extrabold leading-tight">تواصل</h1>
          <p className="mt-1 text-[13.5px] font-medium text-white/85">دردشة • مكالمات • مساعد ذكي</p>
        </div>
      </div>

      <div className="relative -mt-16 flex-1 overflow-y-auto px-5 pb-8">
        <div className="card p-5 shadow-soft">
          <div className="mb-5 grid grid-cols-2 rounded-2xl bg-surface2 p-1">
            {[
              { key: 'login', label: 'تسجيل الدخول' },
              { key: 'register', label: 'حساب جديد' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setMode(tab.key);
                  setError('');
                }}
                className={`rounded-xl py-2 text-[13.5px] font-bold transition ${
                  mode === tab.key ? 'bg-surface text-accent shadow-sm' : 'text-muted'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-3.5">
            {mode === 'register' ? (
              <label className="block">
                <span className="mb-1.5 block px-1 text-[12px] font-bold text-muted">الاسم الكامل</span>
                <div className="relative">
                  <User size={17} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    className="field pr-10"
                    value={form.name}
                    onChange={update('name')}
                    placeholder="مثال: سالم العتيبي"
                    autoComplete="name"
                  />
                </div>
              </label>
            ) : null}

            <label className="block">
              <span className="mb-1.5 block px-1 text-[12px] font-bold text-muted">رقم الجوال</span>
              <div className="relative">
                <Phone size={17} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  className="field pr-10 text-left"
                  dir="ltr"
                  value={form.phone}
                  onChange={update('phone')}
                  placeholder="05xxxxxxxx"
                  inputMode="tel"
                  autoComplete="tel"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block px-1 text-[12px] font-bold text-muted">كلمة المرور</span>
              <div className="relative">
                <Lock size={17} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  className="field pr-10 text-left"
                  dir="ltr"
                  type="password"
                  value={form.password}
                  onChange={update('password')}
                  placeholder="••••••"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
              </div>
            </label>

            {error ? <div className="rounded-xl bg-red-500/10 px-3 py-2 text-[12.5px] font-semibold text-red-500">{error}</div> : null}

            <button type="submit" disabled={busy} className="btn btn-primary w-full text-[15px] disabled:opacity-70">
              {busy ? 'جارٍ المتابعة…' : mode === 'login' ? 'دخول' : 'إنشاء الحساب'}
              {!busy ? <ArrowLeft size={18} /> : null}
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={demoLogin}
          disabled={busy}
          className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-dashed border-accent/40 bg-accent/5 px-4 py-3 text-start transition active:scale-[0.99]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-accent">
            <Sparkles size={19} />
          </span>
          <span className="flex-1">
            <span className="block text-[13px] font-extrabold text-accent">دخول سريع للتجربة</span>
            <span className="block text-[11.5px] text-muted">حساب تجريبي جاهز: 0500000000 / 123456</span>
          </span>
        </button>

        <div className="mt-7 grid grid-cols-3 gap-2 text-center">
          {[
            { title: 'رسائل فورية', text: 'تحديث لحظي' },
            { title: 'خصوصية', text: 'تحكّم كامل' },
            { title: 'مساعد ذكي', text: 'داخل التطبيق' },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-line bg-surface/70 px-2 py-3">
              <div className="text-[12px] font-extrabold">{item.title}</div>
              <div className="mt-0.5 text-[10.5px] text-muted">{item.text}</div>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-[11px] text-muted">تواصل — نسخة ١.٠ • جميع الحقوق محفوظة</p>
      </div>
    </div>
  );
}
