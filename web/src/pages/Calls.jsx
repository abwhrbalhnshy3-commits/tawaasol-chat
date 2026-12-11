import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, Phone, PhoneCall, Video } from 'lucide-react';
import { useData } from '../context/DataContext';
import { api } from '../lib/api';
import { callDuration, listTime } from '../lib/time';
import Avatar from '../components/Avatar';
import BottomNav from '../components/BottomNav';
import EmptyState from '../components/EmptyState';

export default function Calls() {
  const navigate = useNavigate();
  const { socket } = useData();
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await api('/calls');
      setCalls(data.calls);
    } catch (err) {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    if (!socket) return undefined;
    const onUpdate = () => load();
    socket.on('calls:updated', onUpdate);
    return () => socket.off('calls:updated', onUpdate);
  }, [socket]);

  const openChat = async (userId) => {
    try {
      const data = await api('/chats/direct', { method: 'POST', body: { userId } });
      navigate(`/chat/${data.chat.id}`);
    } catch (err) {
      /* ignore */
    }
  };

  return (
    <div className="app-frame">
      <header className="header-gradient flex items-center gap-2 px-4 pb-3 pt-3">
        <h1 className="flex-1 text-[22px] font-extrabold">المكالمات</h1>
        <button
          type="button"
          onClick={() => navigate('/new-chat?mode=audio')}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 transition active:scale-95"
          aria-label="مكالمة جديدة"
        >
          <PhoneCall size={19} />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto bg-surface">
        {loading && !calls.length ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <div className="h-12 w-12 animate-pulse rounded-full bg-surface2" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 animate-pulse rounded-full bg-surface2" />
                  <div className="h-2.5 w-1/4 animate-pulse rounded-full bg-surface2" />
                </div>
              </div>
            ))}
          </div>
        ) : calls.length ? (
          <div className="divide-y divide-line/60">
            {calls.map((call) => {
              const missed = call.status === 'missed' && call.direction === 'in';
              const color = missed ? 'text-red-500' : call.direction === 'in' ? 'text-emerald-500' : 'text-sky-500';
              const Icon = call.direction === 'in' ? ArrowDownLeft : ArrowUpRight;
              return (
                <button
                  key={call.id}
                  type="button"
                  onClick={() => openChat(call.user.id)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-start transition hover:bg-surface2/70 active:bg-surface2"
                >
                  <Avatar user={call.user} size={48} />
                  <div className="min-w-0 flex-1">
                    <div className={`truncate text-[14.5px] font-bold ${missed ? 'text-red-500' : ''}`}>{call.user.name}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted">
                      <Icon size={14} className={color} />
                      <span>{call.direction === 'in' ? 'واردة' : 'صادرة'}</span>
                      <span>•</span>
                      <span>{listTime(call.createdAt)}</span>
                      {call.duration > 0 ? (
                        <>
                          <span>•</span>
                          <span>{callDuration(call.duration)}</span>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-full bg-surface2 ${color}`}>
                    {call.type === 'video' ? <Video size={17} /> : <Phone size={17} />}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={Phone}
            title="لا توجد مكالمات"
            text="ابدأ مكالمة صوتية أو مرئية مع جهة اتصال، وسيظهر سجلها هنا."
            action={
              <button type="button" onClick={() => navigate('/new-chat?mode=audio')} className="btn btn-primary mt-1 text-[13px]">
                <PhoneCall size={17} />
                مكالمة جديدة
              </button>
            }
          />
        )}
      </main>

      <BottomNav />
    </div>
  );
}
