import { useEffect, useState } from 'react';
import { Bell, BellRing, Eye } from 'lucide-react';
import { useUI } from '../context/UIContext';
import PageHeader from '../components/PageHeader';
import Toggle from '../components/Toggle';

export default function Notifications() {
  const { notifications, updateNotifications } = useUI();
  const [permission, setPermission] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');

  useEffect(() => {
    setPermission(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
  }, []);

  const askPermission = async () => {
    if (typeof Notification === 'undefined') return;
    const result = await Notification.requestPermission();
    setPermission(result);
  };

  return (
    <div className="app-frame">
      <PageHeader title="الإشعارات" subtitle="تحكّم في تنبيهات الرسائل" />
      <main className="flex-1 overflow-y-auto bg-surface p-4">
        <div className="card divide-y divide-line/60 overflow-hidden">
          <div className="flex items-start gap-3 px-4 py-3.5">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface2 text-accent">
              <Bell size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-semibold">إشعارات الرسائل</div>
              <div className="mt-0.5 text-[11.5px] leading-relaxed text-muted">تنبيه عند وصول رسالة جديدة والتطبيق في الخلفية.</div>
            </div>
            <Toggle checked={notifications.messages} onChange={(value) => updateNotifications({ messages: value })} label="إشعارات الرسائل" />
          </div>

          <div className="flex items-start gap-3 px-4 py-3.5">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface2 text-accent">
              <Eye size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-semibold">معاينة الرسائل</div>
              <div className="mt-0.5 text-[11.5px] leading-relaxed text-muted">إظهار نص الرسالة في الإشعار بدلاً من «لديك رسالة جديدة».</div>
            </div>
            <Toggle checked={notifications.preview} onChange={(value) => updateNotifications({ preview: value })} label="معاينة الرسائل" />
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-line bg-surface2/60 p-4">
          <div className="flex items-center gap-2 text-[13px] font-bold">
            <BellRing size={17} className="text-accent" />
            إشعارات المتصفح
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
            {permission === 'granted'
              ? 'الإشعارات مفعّلة على هذا الجهاز ✅'
              : permission === 'denied'
              ? 'الإشعارات محجوبة من إعدادات المتصفح لهذا الموقع.'
              : permission === 'unsupported'
              ? 'هذا المتصفح لا يدعم إشعارات النظام.'
              : 'فعّل إشعارات النظام لتصلك الرسائل وأنت خارج التطبيق.'}
          </p>
          {permission === 'default' ? (
            <button type="button" onClick={askPermission} className="btn btn-primary mt-3 w-full text-[13px]">
              تفعيل الإشعارات
            </button>
          ) : null}
        </div>
      </main>
    </div>
  );
}
