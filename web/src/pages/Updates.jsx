import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleDashed, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { timeAgo } from '../lib/time';
import Avatar from '../components/Avatar';
import BottomNav from '../components/BottomNav';
import EmptyState from '../components/EmptyState';

export default function Updates() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await api('/status');
      setGroups(data.groups);
    } catch (err) {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, []);

  const mine = groups.find((group) => String(group.user.id) === String(user.id));
  const others = groups.filter((group) => String(group.user.id) !== String(user.id));
  const recent = others.filter((group) => group.unseen > 0);
  const seen = others.filter((group) => group.unseen === 0);
  const latestTime = (group) => (group.items.length ? group.items[group.items.length - 1].createdAt : null);

  const Row = ({ group }) => (
    <button
      type="button"
      onClick={() => navigate(`/status/${group.user.id}`)}
      className="flex w-full items-center gap-3 px-4 py-2.5 text-start transition hover:bg-surface2/70 active:bg-surface2"
    >
      <Avatar user={group.user} size={50} ring={group.unseen > 0} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14.5px] font-bold">{group.user.name}</div>
        <div className="truncate text-[11.5px] text-muted">{timeAgo(latestTime(group))}</div>
      </div>
      {group.unseen > 0 ? (
        <span className="flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-accent px-1.5 text-[10.5px] font-extrabold text-[color:var(--accent-ink)]">
          {group.unseen}
        </span>
      ) : null}
    </button>
  );

  return (
    <div className="app-frame">
      <header className="header-gradient flex items-center gap-2 px-4 pb-3 pt-3">
        <h1 className="flex-1 text-[22px] font-extrabold">التحديثات</h1>
        <button
          type="button"
          onClick={() => navigate('/status/new')}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 transition active:scale-95"
          aria-label="تحديث جديد"
        >
          <Plus size={21} />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto bg-surface pb-4">
        <button
          type="button"
          onClick={() => (mine ? navigate(`/status/${user.id}`) : navigate('/status/new'))}
          className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition hover:bg-surface2/70"
        >
          <div className="relative">
            {mine ? <Avatar user={user} size={50} ring /> : <Avatar user={user} size={50} />}
            {!mine ? (
              <span className="absolute -bottom-0.5 -left-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-surface bg-accent text-[color:var(--accent-ink)]">
                <Plus size={13} strokeWidth={3} />
              </span>
            ) : null}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[14.5px] font-extrabold">حالتي</div>
            <div className="text-[11.5px] text-muted">
              {mine ? `${mine.items.length} تحديث • ${timeAgo(latestTime(mine))}` : 'انقر لإضافة تحديث يختفي بعد ٢٤ ساعة'}
            </div>
          </div>
          {mine ? <CircleDashed size={18} className="text-accent" /> : null}
        </button>

        <div className="mx-4 my-1 h-px bg-line" />

        {loading && !groups.length ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <div className="h-[50px] w-[50px] animate-pulse rounded-full bg-surface2" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 animate-pulse rounded-full bg-surface2" />
                  <div className="h-2.5 w-1/4 animate-pulse rounded-full bg-surface2" />
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {recent.length ? (
          <div className="pt-2">
            <div className="section-title mb-1 px-4">التحديثات الأخيرة</div>
            {recent.map((group) => (
              <Row key={group.user.id} group={group} />
            ))}
          </div>
        ) : null}

        {seen.length ? (
          <div className="pt-2">
            <div className="section-title mb-1 px-4">تمت المشاهدة</div>
            {seen.map((group) => (
              <Row key={group.user.id} group={group} />
            ))}
          </div>
        ) : null}

        {!loading && !groups.length ? (
          <EmptyState
            icon={CircleDashed}
            title="لا توجد تحديثات"
            text="شارك أول تحديث نصي مع جهات اتصالك، وسيختفي تلقائياً بعد ٢٤ ساعة."
            action={
              <button type="button" onClick={() => navigate('/status/new')} className="btn btn-primary mt-1 text-[13px]">
                <Plus size={17} />
                نشر تحديث
              </button>
            }
          />
        ) : null}
      </main>

      <BottomNav />
    </div>
  );
}
