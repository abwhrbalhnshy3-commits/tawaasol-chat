export default function Logo({ size = 64, className = '' }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tawasol-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#00d1a0" />
          <stop offset="1" stopColor="#007a63" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#tawasol-logo)" />
      <path
        d="M32 13c-10.5 0-19 7.4-19 16.6 0 5.2 2.8 9.8 7.2 12.8v8.1c0 .9 1 1.4 1.7.9l7-4.5c1 .2 2 .3 3.1.3 10.5 0 19-7.4 19-16.6S42.5 13 32 13z"
        fill="#fff"
      />
      <circle cx="24" cy="30" r="2.4" fill="#007a63" />
      <circle cx="32" cy="30" r="2.4" fill="#007a63" />
      <circle cx="40" cy="30" r="2.4" fill="#007a63" />
    </svg>
  );
}
