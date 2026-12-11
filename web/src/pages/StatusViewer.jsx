import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { timeAgo } from '../lib/time';
import Avatar from '../components/Avatar';

export const STATUS_BACKGROUNDS = {
  sunset: 'linear-gradient(160deg,#ff9a3d,#ff5f6d)',
  ocean: 'linear-gradient(160deg,#0ea5e9,#0b3b6f)',
  forest: 'linear-gradient(160deg,#16a34a,#065f46)',
  violet: 'linear-gradient(160deg,#8b5cf6,#4c1d95)',
  night: 'linear-gradient(160deg,#1e293b,#0b1220)',
  rose: 'linear-gradient(160deg,#fb7185,#9f1239)',
};

export default function StatusViewer() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await api('/status');
      const found = data.groups.find((g) => String(g.user.id) === String(userId));
      setGroup(found || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const items = group ? group.items : [];
  const current = items[index];
  const mine = group && String(group.user.id) === String(user.id);

  useEffect(() => {
    if (!current) return undefined;
    if (!mine) api(`/status/${current.id}/view`, { method: 'POST' }).catch(() => {});
    const timer = setTimeout(() => {
      if (index < items.length - 1) setIndex(index + 1);
      else navigate('/updates', { replace: true });
    }, 5000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current && current.id, index, items.length]);

  const next = () => {
    if (index < items.length - 1) setIndex(index + 1);
    else navigate('/updates', { replace: true });
  };
  const prev = () => {
    if (index > 0) setIndex(index - 1);
  };

  const remove = async () => {
    if (!current) return;
    await api(`/status/${current.id}`, { method: 'DELETE' }).catch(() => {});
    if (items.length <= 1) navigate('/updates', { replace: true });
    else {
      const remaining = items.filter((item) => item.id !== current.id);
      setGroup({ ...group, items: remaining });
      setIndex(0);
    }
  };

  if (loading) {
    return (
      <div className="app-frame items-center justify-center">
        <div className="text-[13px] font-semibold text-muted">جارٍ التحميل…</div>
      </div>
    );
  }

  if (!group || !current) {
    return (
      <div className="app-frame items-center justify-center px-8 text-center">
        <p className="text-[14px] font-bold">لا توجد تحديثات لهذا المستخدم</p>
        <button type="button" onClick={() => navigate('/updates')} className="btn btn-primary mt-4 text-[13px]">
          العودة
        </button>
      </div>
    );
  }

  return (
    <div className="app-frame" style={{ background: STATUS_BACKGROUNDS[current.bg] || STATUS_BACKGROUNDS.sunset }}>
      <div className="flex h-full flex-col">
        <div className="flex gap-1 px-3 pt-3">
          {items.map((item, i) => (
            <div key={item.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              <div
                className="h-full rounded-full bg-white"
                style={{
                  width: i < index ? '100%' : i === index ? '100%' : '0%',
                  animation: i === index ? 'progressFill 5s linear forwards' : 'none',
                }}
              />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 px-4 py-3 text-white">
          <Avatar user={group.user} size={38} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-extrabold">{mine ? 'حالتي' : group.user.name}</div>
            <div className="text-[11px] opacity-80">
              {timeAgo(current.createdAt)} • {current.views} مشاهدة
            </div>
          </div>
          {mine ? (
            <button type="button" onClick={remove} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15" aria-label="حذف">
              <Trash2 size={17} />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => navigate('/updates')}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15"
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative flex flex-1 items-center justify-center px-7 pb-16 text-center">
          <p className="max-w-[85%] whitespace-pre-wrap text-[26px] font-bold leading-relaxed text-white drop-shadow-md">{current.text}</p>
          <button type="button" onClick={prev} className="absolute inset-y-0 right-0 w-1/3" aria-label="السابق" />
          <button type="button" onClick={next} className="absolute inset-y-0 left-0 w-1/3" aria-label="التالي" />
        </div>

        <div className="px-4 pb-6 text-center text-[11px] text-white/70">
          {index + 1} من {items.length} • اكتب رداً من المحادثة
        </div>
      </div>
    </div>
  );
}
