import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Phone, Search, UserPlus, Users, Video } from 'lucide-react';
import { api } from '../lib/api';
import { useCall } from '../context/CallContext';
import { useData } from '../context/DataContext';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';

export default function Contacts() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') || 'chat';
  const { loadUsers, users } = useData();
  const { startCall } = useCall();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadUsers()
      .catch(() => {})
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim();
    if (!term) return users;
    return users.filter((user) => user.name.includes(term) || (user.phone || '').includes(term));
  }, [users, query]);

  const open = async (user) => {
    if (mode === 'audio' || mode === 'video') {
      try {
        await startCall(user, mode);
      } catch (err) {
        setError(err.message || 'تعذّر بدء المكالمة');
      }
      return;
    }
    try {
      const data = await api('/chats/direct', { method: 'POST', body: { userId: user.id } });
      navigate(`/chat/${data.chat.id}`, { replace: true });
    } catch (err) {
      setError(err.message || 'تعذّر إنشاء المحادثة');
    }
  };

  const title = mode === 'audio' ? 'مكالمة صوتية' : mode === 'video' ? 'مكالمة فيديو' : 'جهات الاتصال';
  const subtitle = mode === 'chat' ? `${users.length} جهة اتصال متاحة` : 'اختر شخصاً لبدء المكالمة';

  return (
    <div className="app-frame">
      <PageHeader title={title} subtitle={subtitle} />
      <main className="flex-1 overflow-y-auto bg-surface">
        <div className="px-4 pt-3">
          <div className="flex items-center gap-2 rounded-full border border-line bg-surface2 px-4 py-2.5">
            <Search size={17} className="text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ابحث بالاسم أو رقم الجوال…"
              className="w-full bg-transparent text-[13.5px] outline-none"
            />
          </div>
        </div>

        {error ? <div className="mx-4 mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-[12.5px] font-semibold text-red-500">{error}</div> : null}

        {mode === 'chat' ? (
          <button
            type="button"
            onClick={() => navigate('/new-group')}
            className="mt-3 flex w-full items-center gap-3 border-y border-line px-4 py-3 text-start transition hover:bg-surface2/70"
          >
            <span className="brand-gradient flex h-11 w-11 items-center justify-center rounded-full">
              <Users size={20} />
            </span>
            <span className="flex-1 text-[14px] font-bold">مجموعة جديدة</span>
          </button>
        ) : null}

        {loading && !users.length ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <div className="h-12 w-12 animate-pulse rounded-full bg-surface2" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 animate-pulse rounded-full bg-surface2" />
                  <div className="h-2.5 w-1/2 animate-pulse rounded-full bg-surface2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length ? (
          <div className="divide-y divide-line/60">
            {filtered.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => open(user)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-start transition hover:bg-surface2/70 active:bg-surface2"
              >
                <Avatar user={user} size={46} showOnline />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-bold">{user.name}</div>
                  <div className="truncate text-[11.5px] text-muted">{user.about || 'متاح'}</div>
                </div>
                <span className="text-muted">
                  {mode === 'audio' ? <Phone size={18} /> : mode === 'video' ? <Video size={19} /> : <UserPlus size={18} />}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState icon={UserPlus} title="لا توجد نتائج" text="جرّب البحث باسم آخر أو برقم جوال مختلف." />
        )}
        <div className="h-4" />
      </main>
    </div>
  );
}
