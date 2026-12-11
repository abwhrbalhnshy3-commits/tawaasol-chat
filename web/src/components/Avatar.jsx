const GRADIENTS = [
  ['#00b894', '#007a63'],
  ['#7c5cff', '#5b3df5'],
  ['#f59e0b', '#d97706'],
  ['#ef4444', '#b91c1c'],
  ['#0ea5e9', '#0369a1'],
  ['#ec4899', '#be185d'],
  ['#14b8a6', '#0f766e'],
  ['#8b5cf6', '#6d28d9'],
  ['#f97316', '#c2410c'],
  ['#06b6d4', '#0e7490'],
];

function hashString(value) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(hash);
}

export function initialsOf(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

export function gradientFor(name) {
  const palette = GRADIENTS[hashString(String(name || '?')) % GRADIENTS.length];
  return `linear-gradient(140deg, ${palette[0]}, ${palette[1]})`;
}

export default function Avatar({ user, size = 48, ring = false, showOnline = false, className = '' }) {
  const name = (user && user.name) || 'مستخدم';
  const avatar = user && user.avatar;
  const online = !!(user && user.online);

  const inner = (
    <div
      className="flex h-full w-full items-center justify-center overflow-hidden rounded-full font-bold text-white select-none"
      style={{ background: avatar ? '#00000010' : gradientFor(name), fontSize: size * 0.36 }}
    >
      {avatar ? <img src={avatar} alt={name} className="h-full w-full object-cover" /> : initialsOf(name)}
    </div>
  );

  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      {ring ? (
        <div className="status-ring h-full w-full">
          <div className="h-full w-full rounded-full bg-surface p-[2px]">{inner}</div>
        </div>
      ) : (
        inner
      )}
      {showOnline ? (
        <span
          className="absolute bottom-0 left-0 block rounded-full border-2"
          style={{
            width: Math.max(10, size * 0.26),
            height: Math.max(10, size * 0.26),
            background: online ? '#22c55e' : '#9aa7ae',
            borderColor: 'var(--surface)',
          }}
        />
      ) : null}
    </div>
  );
}
