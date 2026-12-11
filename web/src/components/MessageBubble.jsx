import { Check, CheckCheck } from 'lucide-react';
import { timeHM } from '../lib/time';
import { useLongPress } from '../lib/useLongPress';

const NAME_COLORS = ['#e11d48', '#7c3aed', '#0369a1', '#c2410c', '#0f766e', '#a21caf', '#b45309'];

export function senderColor(name) {
  let hash = 0;
  for (let i = 0; i < String(name).length; i += 1) hash = (hash * 31 + String(name).charCodeAt(i)) | 0;
  return NAME_COLORS[Math.abs(hash) % NAME_COLORS.length];
}

export default function MessageBubble({ message, mine, senderName, showSender, meId, onLongPress, onOpenImage }) {
  const { consume, ...pressHandlers } = useLongPress((event) => {
    if (onLongPress) onLongPress(message);
  });

  const reactions = message.reactions || [];
  const grouped = reactions.reduce((acc, reaction) => {
    acc[reaction.emoji] = (acc[reaction.emoji] || 0) + 1;
    return acc;
  }, {});
  const readByOther = message.readBy.some((id) => String(id) !== String(meId));

  if (message.type === 'system') {
    return (
      <div className="flex justify-center px-4 py-1.5">
        <span className="date-chip text-[11px] italic">{message.text}</span>
      </div>
    );
  }

  return (
    <div className={`flex px-2.5 py-[2px] ${mine ? 'justify-end' : 'justify-start'} pop-in`}>
      <div className="max-w-[80%]">
        {showSender && !mine ? (
          <div className="mb-0.5 px-1 text-[11.5px] font-extrabold" style={{ color: senderColor(senderName) }}>
            {senderName}
          </div>
        ) : null}
        <div
          className={`bubble ${mine ? 'bubble-mine' : 'bubble-their'} select-none`}
          {...pressHandlers}
          role="button"
          tabIndex={-1}
        >
          {message.replyTo ? (
            <div
              className="mb-1.5 rounded-lg border-s-[3px] px-2 py-1 text-[11.5px] leading-snug"
              style={{ borderColor: 'var(--accent)', background: 'rgba(0,0,0,0.06)' }}
            >
              <div className="font-extrabold opacity-90">{message.replyTo.name}</div>
              <div className="line-clamp-2 opacity-75">{message.replyTo.text || 'مرفق'}</div>
            </div>
          ) : null}

          {message.type === 'image' && message.mediaUrl ? (
            <img
              src={message.mediaUrl}
              alt="صورة"
              onClick={(event) => {
                event.stopPropagation();
                if (onOpenImage) onOpenImage(message.mediaUrl);
              }}
              className="mb-1.5 max-h-[280px] w-full cursor-zoom-in rounded-xl object-cover"
            />
          ) : null}

          {message.type === 'audio' && message.mediaUrl ? (
            <div className="mb-1 flex items-center gap-2">
              <audio controls src={message.mediaUrl} className="h-9 w-[210px] max-w-full" />
            </div>
          ) : null}

          {message.type === 'video' && message.mediaUrl ? (
            <video controls src={message.mediaUrl} className="mb-1.5 max-h-[280px] w-full rounded-xl" />
          ) : null}

          {message.deleted ? (
            <div className="italic opacity-60">تم حذف هذه الرسالة</div>
          ) : message.text ? (
            <div className="whitespace-pre-wrap">{message.text}</div>
          ) : null}

          <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] leading-none opacity-60">
            <span>{timeHM(message.createdAt)}</span>
            {mine ? readByOther ? <CheckCheck size={13} className="text-[#53bdeb]" /> : <Check size={13} /> : null}
          </div>

          {Object.keys(grouped).length ? (
            <div className="absolute -bottom-2.5 start-2 flex items-center gap-0.5 rounded-full border border-line bg-surface px-1.5 py-0.5 text-[10.5px] shadow-sm">
              {Object.entries(grouped).map(([emoji, count]) => (
                <span key={emoji}>
                  {emoji}
                  {count > 1 ? <span className="ms-0.5 text-[9px] text-muted">{count}</span> : null}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
