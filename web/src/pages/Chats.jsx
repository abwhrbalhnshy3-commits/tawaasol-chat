import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive,
  BellOff,
  BellRing,
  CircleDashed,
  MessageCircle,
  MessageSquarePlus,
  MoreVertical,
  Pin,
  PinOff,
  Plus,
  Search,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { api } from '../lib/api';
import Avatar from '../components/Avatar';
import BottomNav from '../components/BottomNav';
import ChatListItem from '../components/ChatListItem';
import EmptyState from '../components/EmptyState';
import { Sheet, SheetItem } from '../components/Sheet';

const FILTERS = [
  { key: 'all', label: 'الكل' },
  { key: 'unread', label: 'غير مقروءة' },
  { key: 'groups', label: 'المجموعات' },
  { key: 'archived', label: 'المؤرشفة' },
];

export default function Chats() {
  const { user } = useAuth();
  const { chats, chatsLoading, refreshChats } = useData();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [fabOpen, setFabOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetChat, setSheetChat] = useState(null);

  useEffect(() => {
    refreshChats();
  }, [refreshChats]);

  const visible = useMemo(() => {
    const term = query.trim();
    return chats
      .filter((chat) => {
        if (filter === 'archived' ? !chat.archived : chat.archived) return false;
        if (filter === 'unread' && !chat.unread) return false;
        if (filter === 'groups' && chat.type !== 'group') return false;
        if (!term) return true;
        const other = chat.type === 'direct' ? chat.members.find((m) => String(m.id) !== String(user.id)) : null;
        const name = chat.type === 'group' ? chat.name : other ? other.name : '';
        return name.includes(term) || (chat.lastMessage && (chat.lastMessage.text || '').includes(term));
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      });
  }, [chats, query, filter, user]);

  const toggleFlag = async (chat, key) => {
    setSheetChat(null);
    try {
      await api(`/chats/${chat.id}`, { method: 'PATCH', body: { [key]: !chat[key] } });
      refreshChats();
    } catch (err) {
      /* ignore */
    }
  };

  return (
    <div className="app-frame">
      <header className="header-gradient px-4 pb-3 pt-3">
        <div className="flex items-center gap-2">
          <h1 className="flex-1 text-[22px] font-extrabold">تواصل</h1>
          <button
            type="button"
            onClick={() => navigate('/assistant')}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 transition active:scale-95"
            aria-label="المساعد الذكي"
          >
            <Sparkles size={19} />
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95 hover:bg-white/10"
            aria-label="القائمة"
          >
            <MoreVertical size={20} />
          </button>
          <button type="button" onClick={() => navigate('/settings')} aria-label="الملف الشخصي">
            <Avatar user={user} size={36} />
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-full bg-white/15 px-4 py-2">
          <Search size={17} className="shrink-0 text-white/80" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ابحث في المحادثات…"
            className="w-full bg-transparent text-[13.5px] text-white outline-none placeholder:text-white/70"
          />
        </div>

        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11.5px] font-bold transition ${
                filter === item.key ? 'bg-surface text-accent shadow-sm' : 'bg-white/15 text-white/90'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <div className="relative flex flex-1 flex-col overflow-hidden bg-surface">
        <main className="flex-1 overflow-y-auto">
          {chatsLoading && !chats.length ? (
            <div className="space-y-1 p-3">
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <div key={row} className="flex items-center gap-3 px-2 py-3">
                  <div className="h-[52px] w-[52px] animate-pulse rounded-full bg-surface2" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/3 animate-pulse rounded-full bg-surface2" />
                    <div className="h-2.5 w-2/3 animate-pulse rounded-full bg-surface2" />
                  </div>
                </div>
              ))}
            </div>
          ) : visible.length ? (
            <div className="divide-y divide-line/60">
              {visible.map((chat) => (
                <ChatListItem
                  key={chat.id}
                  chat={chat}
                  meId={user.id}
                  onClick={() => navigate(`/chat/${chat.id}`)}
                  onLongPress={() => setSheetChat(chat)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={MessageCircle}
              title={query || filter !== 'all' ? 'لا توجد نتائج' : 'لا توجد محادثات بعد'}
              text={query || filter !== 'all' ? 'جرّب كلمة بحث أخرى أو غيّر التصفية.' : 'ابدأ محادثة جديدة مع جهة اتصال أو أنشئ مجموعة.'}
              action={
                <button type="button" onClick={() => navigate('/new-chat')} className="btn btn-primary mt-1 text-[13px]">
                  <MessageSquarePlus size={17} />
                  محادثة جديدة
                </button>
              }
            />
          )}
        </main>

        <button
          type="button"
          onClick={() => setFabOpen(true)}
          className="brand-gradient absolute bottom-5 left-4 z-10 flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg transition active:scale-95"
          aria-label="إجراء جديد"
        >
          <Plus size={26} />
        </button>
      </div>

      <BottomNav />

      <Sheet open={fabOpen} onClose={() => setFabOpen(false)} title="إجراء جديد">
        <SheetItem
          icon={MessageSquarePlus}
          label="محادثة جديدة"
          hint="ابدأ محادثة فردية"
          onClick={() => {
            setFabOpen(false);
            navigate('/new-chat');
          }}
        />
        <SheetItem
          icon={Users}
          label="مجموعة جديدة"
          hint="أنشئ مجموعة واختر الأعضاء"
          onClick={() => {
            setFabOpen(false);
            navigate('/new-group');
          }}
        />
        <SheetItem
          icon={CircleDashed}
          label="تحديث الحالة"
          hint="شارك حالة تختفي بعد ٢٤ ساعة"
          onClick={() => {
            setFabOpen(false);
            navigate('/status/new');
          }}
        />
        <SheetItem
          icon={Sparkles}
          label="المساعد الذكي"
          hint="اسأل، لخّص، واكتب رسائل"
          onClick={() => {
            setFabOpen(false);
            navigate('/assistant');
          }}
        />
      </Sheet>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)}>
        <SheetItem
          icon={Users}
          label="جهات الاتصال"
          onClick={() => {
            setMenuOpen(false);
            navigate('/new-chat');
          }}
        />
        <SheetItem
          icon={Sparkles}
          label="المساعد الذكي"
          onClick={() => {
            setMenuOpen(false);
            navigate('/assistant');
          }}
        />
        <SheetItem
          icon={Settings}
          label="الإعدادات"
          onClick={() => {
            setMenuOpen(false);
            navigate('/settings');
          }}
        />
      </Sheet>

      <Sheet open={!!sheetChat} onClose={() => setSheetChat(null)} title={sheetChat ? (sheetChat.type === 'group' ? sheetChat.name : sheetChat.members.find((m) => String(m.id) !== String(user.id))?.name) : ''}>
        {sheetChat ? (
          <>
            <SheetItem
              icon={sheetChat.pinned ? PinOff : Pin}
              label={sheetChat.pinned ? 'إلغاء التثبيت' : 'تثبيت المحادثة'}
              onClick={() => toggleFlag(sheetChat, 'pinned')}
            />
            <SheetItem
              icon={sheetChat.muted ? BellRing : BellOff}
              label={sheetChat.muted ? 'إلغاء الكتم' : 'كتم الإشعارات'}
              onClick={() => toggleFlag(sheetChat, 'muted')}
            />
            <SheetItem
              icon={Archive}
              label={sheetChat.archived ? 'استعادة من الأرشيف' : 'أرشفة المحادثة'}
              onClick={() => toggleFlag(sheetChat, 'archived')}
            />
            <SheetItem
              icon={MessageCircle}
              label="فتح المحادثة"
              onClick={() => {
                const id = sheetChat.id;
                setSheetChat(null);
                navigate(`/chat/${id}`);
              }}
            />
          </>
        ) : null}
      </Sheet>
    </div>
  );
}
