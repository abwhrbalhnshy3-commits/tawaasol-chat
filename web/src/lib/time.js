const LOCALE = 'ar-EG-u-nu-latn';

function toDate(value) {
  return value instanceof Date ? value : new Date(value);
}

export function timeHM(value) {
  return new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' }).format(toDate(value));
}

function startOfDay(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function dayDiff(value) {
  const date = startOfDay(toDate(value));
  const today = startOfDay(new Date());
  return Math.round((today - date) / (24 * 60 * 60 * 1000));
}

export function listTime(value) {
  if (!value) return '';
  const diff = dayDiff(value);
  if (diff === 0) return timeHM(value);
  if (diff === 1) return 'أمس';
  if (diff < 7) return new Intl.DateTimeFormat('ar-EG', { weekday: 'long' }).format(toDate(value));
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'numeric', year: 'numeric' }).format(toDate(value));
}

export function dayLabel(value) {
  const diff = dayDiff(value);
  if (diff === 0) return 'اليوم';
  if (diff === 1) return 'أمس';
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }).format(toDate(value));
}

export function lastSeenLabel(value) {
  if (!value) return 'غير متصل';
  const minutes = Math.floor((Date.now() - toDate(value).getTime()) / 60000);
  if (minutes < 1) return 'متصل الآن';
  if (minutes < 60) return `آخر ظهور قبل ${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `آخر ظهور قبل ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'آخر ظهور أمس';
  return `آخر ظهور ${new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long' }).format(toDate(value))}`;
}

export function timeAgo(value) {
  const minutes = Math.floor((Date.now() - toDate(value).getTime()) / 60000);
  if (minutes < 1) return 'الآن';
  if (minutes < 60) return `قبل ${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `قبل ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  return `قبل ${days} يوم`;
}

export function callDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${m}:${String(rest).padStart(2, '0')}`;
}

export function clockDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = s % 60;
  const base = `${String(m).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
  return h > 0 ? `${h}:${base}` : base;
}
