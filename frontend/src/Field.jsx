export function Field({ label, error, children, className = "" }) {
  return (
    <label className={`flex flex-1 flex-col gap-1.5 ${className}`}>
      <span className="text-[13px] text-neutral-400">{label}</span>
      {children}
      {error && <small className="text-xs text-red-400">{error}</small>}
    </label>
  );
}
