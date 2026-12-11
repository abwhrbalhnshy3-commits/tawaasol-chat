export function Sheet({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px] fade-in" onClick={onClose} />
      <div className="sheet-panel relative max-h-[86vh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl border-t border-line bg-surface pb-safe">
        <div className="sticky top-0 z-10 bg-surface pt-2">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-line" />
          {title ? <div className="px-4 pb-2 pt-3 text-center text-sm font-bold text-muted">{title}</div> : null}
        </div>
        <div className="px-2 pb-4">{children}</div>
      </div>
    </div>
  );
}

export function SheetItem({ icon: Icon, label, hint, onClick, danger = false, trailing = null }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-start transition hover:bg-surface2 active:scale-[0.99] ${
        danger ? 'text-red-500' : 'text-ink'
      }`}
    >
      {Icon ? (
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            danger ? 'bg-red-500/10 text-red-500' : 'bg-surface2 text-accent'
          }`}
        >
          <Icon size={19} />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-semibold">{label}</span>
        {hint ? <span className="block truncate text-[12px] text-muted">{hint}</span> : null}
      </span>
      {trailing}
    </button>
  );
}
