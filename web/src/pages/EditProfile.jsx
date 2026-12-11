import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Loader2, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, uploadFile } from '../lib/api';
import Avatar from '../components/Avatar';
import PageHeader from '../components/PageHeader';

export default function EditProfile() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user.name || '');
  const [about, setAbout] = useState(user.about || '');
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pickAvatar = async (event) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const uploaded = await uploadFile(file);
      const data = await api('/auth/me', { method: 'PATCH', body: { avatar: uploaded.url } });
      setAvatar(data.user.avatar);
      updateUser({ avatar: data.user.avatar });
    } catch (err) {
      setError(err.message || 'تعذّر رفع الصورة');
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (name.trim().length < 2) {
      setError('الاسم قصير جداً');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const data = await api('/auth/me', { method: 'PATCH', body: { name: name.trim(), about: about.trim() } });
      updateUser(data.user);
      navigate(-1);
    } catch (err) {
      setError(err.message || 'تعذّر حفظ التغييرات');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app-frame">
      <PageHeader
        title="الملف الشخصي"
        subtitle="معلوماتك الظاهرة لجهات اتصالك"
        right={
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="flex h-10 items-center gap-1.5 rounded-full bg-white/20 px-4 text-[12.5px] font-bold transition active:scale-95 disabled:opacity-60"
          >
            <Save size={15} />
            حفظ
          </button>
        }
      />

      <main className="flex-1 overflow-y-auto p-5">
        <div className="flex flex-col items-center">
          <div className="relative">
            <Avatar user={{ ...user, name: name || user.name, avatar }} size={112} />
            <label className="absolute bottom-0 left-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-surface bg-accent text-[color:var(--accent-ink)] shadow">
              {uploading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={17} />}
              <input type="file" accept="image/*" onChange={pickAvatar} className="hidden" />
            </label>
          </div>
          <p className="mt-3 text-[11.5px] text-muted">اضغط الكاميرا لتغيير صورتك</p>
        </div>

        <div className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-1.5 block px-1 text-[12px] font-bold text-muted">الاسم</span>
            <input value={name} onChange={(event) => setName(event.target.value)} className="field" placeholder="اسمك" maxLength={60} />
          </label>

          <label className="block">
            <span className="mb-1.5 block px-1 text-[12px] font-bold text-muted">النبذة</span>
            <textarea
              value={about}
              onChange={(event) => setAbout(event.target.value.slice(0, 140))}
              rows={3}
              className="field resize-none"
              placeholder="اكتب شيئاً عنك…"
            />
            <span className="mt-1 block px-1 text-end text-[10.5px] text-muted">{about.length}/140</span>
          </label>

          <label className="block">
            <span className="mb-1.5 block px-1 text-[12px] font-bold text-muted">رقم الجوال</span>
            <input value={user.phone} readOnly dir="ltr" className="field cursor-not-allowed text-left opacity-70" />
            <span className="mt-1 block px-1 text-[10.5px] text-muted">لا يمكن تغيير رقم الجوال حالياً.</span>
          </label>

          {error ? <div className="rounded-xl bg-red-500/10 px-3 py-2 text-[12.5px] font-semibold text-red-500">{error}</div> : null}
        </div>
      </main>
    </div>
  );
}
