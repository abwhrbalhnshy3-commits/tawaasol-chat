import { useState } from 'react';
import { CheckCheck, Eye, EyeOff, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import PageHeader from '../components/PageHeader';
import Toggle from '../components/Toggle';

export default function Privacy() {
  const { user, updateUser } = useAuth();
  const [settings, setSettings] = useState({
    showLastSeen: user.settings?.showLastSeen !== false,
    readReceipts: user.settings?.readReceipts !== false,
    profilePhotoVisible: user.settings?.profilePhotoVisible !== false,
  });
  const [saving, setSaving] = useState(false);

  const toggle = async (key) => {
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
    setSaving(true);
    try {
      const data = await api('/auth/me', { method: 'PATCH', body: { settings: { [key]: next[key] } } });
      updateUser({ settings: data.user.settings });
    } catch (err) {
      setSettings(settings);
    } finally {
      setSaving(false);
    }
  };

  const rows = [
    {
      key: 'showLastSeen',
      icon: settings.showLastSeen ? Eye : EyeOff,
      label: 'آخر ظهور',
      hint: 'السماح للآخرين برؤية وقت آخر ظهور لك',
    },
    {
      key: 'readReceipts',
      icon: CheckCheck,
      label: 'إشعارات القراءة',
      hint: 'عند الإيقاف لن تظهر علامات القراءة للطرف الآخر',
    },
    {
      key: 'profilePhotoVisible',
      icon: Lock,
      label: 'صورتي الشخصية',
      hint: 'إظهار صورتك لجهات الاتصال',
    },
  ];

  return (
    <div className="app-frame">
      <PageHeader title="الخصوصية" subtitle={saving ? 'جارٍ الحفظ…' : 'تحكّم بما يراه الآخرون'} />
      <main className="flex-1 overflow-y-auto bg-surface p-4">
        <div className="card divide-y divide-line/60 overflow-hidden">
          {rows.map((row) => (
            <div key={row.key} className="flex items-start gap-3 px-4 py-3.5">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface2 text-accent">
                <row.icon size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-semibold">{row.label}</div>
                <div className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{row.hint}</div>
              </div>
              <Toggle checked={settings[row.key]} onChange={() => toggle(row.key)} label={row.label} />
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-2xl border border-line bg-surface2/60 p-4 text-[12px] leading-relaxed text-muted">
          يتم تطبيق هذه الإعدادات على الخادم مباشرةً، وتؤثر على ما يظهر لجهات اتصالك في المحادثات والمكالمات.
        </div>
      </main>
    </div>
  );
}
