export default function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-8 py-16 text-center">
      {Icon ? (
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-surface2 text-accent">
          <Icon size={36} strokeWidth={1.6} />
        </div>
      ) : null}
      <h3 className="text-[16px] font-extrabold">{title}</h3>
      {text ? <p className="max-w-[260px] text-[13px] leading-relaxed text-muted">{text}</p> : null}
      {action}
    </div>
  );
}
