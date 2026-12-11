import { BellOff, Check, CheckCheck, Pin } from 'lucide-react';
import Avatar from './Avatar';
import { listTime } from '../lib/time';
import { useLongPress } from '../lib/useLongPress';

function previewOf(chat, meId) {
  const message = chat.lastMessage;
  if (!message) return { text: chat.type === 'group' ? 'لا توجد رسائل بعد' : 'ابدأ المحادثة الآن', system: false };
  if (message.deleted) return { text: 'تم حذف رسالة', system: true };
  const body =
    message.type === 'image'
      ? '📷 صورة'
      : message.type === 'audio'
      ? '🎤 رسالة صوتية'
      : message.type === 'video'
      ? '🎬 مقطع فيديو'
      : message.text || '';
  if (message.type === 'system') return { text: body, system: true };
  const mine = String(message.senderId) === String(meId);
  if (mine) return { text: `أنت: ${body}`, system: false };
  if (chat.type === 'group' && message.senderName) {
    return { text: `${message.senderName.split(' ')[0]}: ${body}`, system: false };
  }
  return { text: body, system: false };
}

export default function ChatListItem({ chat, meId, onClick, onLongPress }) {
  const other = chat.type === 'direct' ? chat.members.find((m) => String(m.id) !== String(meId)) : null;
  const name = chat.type === 'group' ? chat.name : other ? other.name : 'مستخدم';
  const avatarUser = chat.type === 'group' ? { name, avatar: chat.avatar } : other;
  const preview = previewOf(chat, meId);
  const mine = chat.lastMessage && String(chat.lastMessage.senderId) === String(meId);
  const readByOther =
    chat.lastMessage && chat.lastMessage.readBy.some((id) => String(id) !== String(meId));
  const { consume, ...pressHandlers } = useLongPress((event) => {
    if (onLongPress) onLongPress(event);
  });

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => {
        if (consume()) return;
        onClick();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onClick();
      }}
      className="flex cursor-pointer items-center gap-3 px-4 py-2.5 transition active:bg-surface2 hover:bg-surface2/70"
      {...pressHandlers}
    >
      <Avatar user={avatarUser} size={52} showOnline={chat.type === 'direct'} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[15px] font-bold">{name}</span>
          {chat.type === 'group' ? (
            <span className="rounded-full bg-surface2 px-1.5 py-0.5 text-[9.5px] font-bold text-muted">مجموعة</span>
          ) : null}
          {chat.pinned ? <Pin size={12} className="shrink-0 text-muted" /> : null}
          <span className="ms-auto shrink-0 text-[11px] font-semibold text-muted">{listTime(chat.updatedAt)}</span>
        </div>
        <div className="mt-0.5 flex items-center gap-1.5">
          {mine && !preview.system ? (
            readByOther ? (
              <CheckCheck size={15} className="shrink-0 text-[#53bdeb]" />
            ) : (
              <Check size={15} className="shrink-0 text-muted" />
            )
          ) : null}
          <span className={`truncate text-[12.5px] ${chat.unread > 0 ? 'font-semibold text-ink' : 'text-muted'} ${preview.system ? 'italic' : ''}`}>
            {preview.text}
          </span>
          {chat.muted ? <BellOff size={13} className="shrink-0 text-muted" /> : null}
          {chat.unread > 0 ? (
            <span className="ms-auto flex h-[19px] min-w-[19px] shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-[10.5px] font-extrabold text-[color:var(--accent-ink)]">
              {chat.unread}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
