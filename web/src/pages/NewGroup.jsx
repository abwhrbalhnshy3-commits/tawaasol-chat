import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Search, Users } from 'lucide-react';
import { useData } from '../context/DataContext';
import { api } from '../lib/api';
import Avatar from '../components/Avatar';
import PageHeader from '../components/PageHeader';

export default function NewGroup() {
  const navigate = useNavigate();
  const { loadUsers, users } = useData();
  const [name, setName] = useState('');
  const [selected, setSelected] = useState([]);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadUsers().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim();
    if (!term) return users;
    return users.filter((user) => user.name.includes(term) || (user.phone || '').includes(term));
  }, [users, query]);

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const create = async () => {
    if (name.trim().length < 2) {
      setError('اكتب اسماً للمجموعة');
      return;
    }
    if (!selected.length) {
      setError('اختر عضواً واحداً على الأقل');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const data = await api('/chats/group', { method: 'POST', body: { name: name.trim(), memberIds: selected } });
      navigate(`/chat/${data.chat.id}`, { replace: true });
    } catch (err) {
      setError(err.message || 'تعذّر إنشاء المجموعة');
    } finally {
      setBusy(false);
    }
  };

  const chosen = users.filter((user) => selected.includes(user.id));

  return (
    <div className="app-frame">
      <PageHeader
        title="مجموعة جديدة"
        subtitle={selected.length ? `${selected.length} عضو مختار` : 'اختر الأعضاء وسمِّ المجموعة'}
        right={
          <button
            type="button"
            onClick={create}
            disabled={busy}
            className="flex h-10 items-center gap-1.5 rounded-full bg-white/20 px-4 text-[12.5px] font-bold transition active:scale-95 disabled:opacity-60"
          >
            <Check size={16} />
            إنشاء
          </button>
        }
      />

      <main className="flex-1 overflow-y-auto bg-surface">
        <div className="px-4 pt-3">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="اسم المجموعة…"
            className="field font-bold"
          />
        </div>

        {chosen.length ? (
          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
            {chosen.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => toggle(user.id)}
                className="flex shrink-0 items-center gap-1.5 rounded-full bg-surface2 py-1 pe-2 ps-1 text-[11.5px] font-semibold"
              >
                <Avatar user={user} size={24} />
                {user.name.split(' ')[0]}
              </button>
            ))}
          </div>
        ) : null}

        <div className="px-4 pt-3">
          <div className="flex items-center gap-2 rounded-full border border-line bg-surface2 px-4 py-2.5">
            <Search size={17} className="text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ابحث عن أعضاء…"
              className="w-full bg-transparent text-[13.5px] outline-none"
            />
          </div>
        </div>

        {error ? <div className="mx-4 mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-[12.5px] font-semibold text-red-500">{error}</div> : null}

        <div className="mt-2 divide-y divide-line/60">
          {filtered.map((user) => {
            const active = selected.includes(user.id);
            return (
              <button
                key={user.id}
                type="button"
                onClick={() => toggle(user.id)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-start transition hover:bg-surface2/70"
              >
                <Avatar user={user} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-bold">{user.name}</div>
                  <div className="truncate text-[11.5px] text-muted">{user.about || 'متاح'}</div>
                </div>
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition ${
                    active ? 'border-accent bg-accent text-[color:var(--accent-ink)]' : 'border-line'
                  }`}
                >
                  {active ? <Check size={14} strokeWidth={3} /> : null}
                </span>
              </button>
            );
          })}
        </div>

        {!users.length ? (
          <div className="flex flex-col items-center gap-2 px-6 py-16 text-center text-muted">
            <Users size={36} strokeWidth={1.6} />
            <p className="text-[13px] font-semibold">لا توجد جهات اتصال متاحة بعد</p>
          </div>
        ) : null}
        <div className="h-4" />
      </main>
    </div>
  );
}
