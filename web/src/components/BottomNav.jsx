import { NavLink } from 'react-router-dom';
import { CircleDashed, MessageCircle, Phone, Settings } from 'lucide-react';
import { useData } from '../context/DataContext';

const items = [
  { to: '/', label: 'المحادثات', icon: MessageCircle, end: true },
  { to: '/updates', label: 'التحديثات', icon: CircleDashed },
  { to: '/calls', label: 'المكالمات', icon: Phone },
  { to: '/settings', label: 'الإعدادات', icon: Settings },
];

export default function BottomNav() {
  const { unreadTotal } = useData();

  return (
    <nav className="relative z-20 grid grid-cols-4 border-t border-line bg-surface pb-safe">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `relative flex flex-col items-center gap-0.5 py-2 text-[10.5px] font-bold transition ${
              isActive ? 'text-accent' : 'text-muted'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span className={`relative flex h-9 w-16 items-center justify-center rounded-full transition ${isActive ? 'bg-accent/10' : ''}`}>
                <item.icon size={21} strokeWidth={isActive ? 2.4 : 1.9} />
                {item.to === '/' && unreadTotal > 0 ? (
                  <span className="absolute -top-0.5 end-2 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-extrabold text-[color:var(--accent-ink)]">
                    {unreadTotal > 99 ? '٩٩+' : unreadTotal}
                  </span>
                ) : null}
              </span>
              {item.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
