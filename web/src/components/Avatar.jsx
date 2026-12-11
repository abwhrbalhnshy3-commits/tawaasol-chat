import { initials } from '../lib/format.js';

const PALETTE = [
  ['#6366f1', '#8b5cf6'],
  ['#0ea5e9', '#22d3ee'],
  ['#f59e0b', '#f97316'],
  ['#10b981', '#34d399'],
  ['#ec4899', '#f472b6'],
  ['#8b5cf6', '#d946ef'],
  ['#ef4444', '#fb7185'],
  ['#14b8a6', '#0ea5e9']
];

function hash(value) {
  let h = 0;
  const text = String(value || '');
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function avatarStyle(seed) {
  const [from, to] = PALETTE[hash(seed) % PALETTE.length];
  return { background: `linear-gradient(140deg, ${from}, ${to})` };
}

export default function Avatar({ name, id, size = '' }) {
  return (
    <div className={`avatar ${size}`.trim()} style={avatarStyle(id || name)} title={name || ''}>
      {initials(name || id)}
    </div>
  );
}
