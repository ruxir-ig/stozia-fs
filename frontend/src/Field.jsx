export function Field({ label, error, children, className = "" }) {
  return (
    <label className={`flex flex-1 flex-col gap-1.5 ${className}`}>
      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
      {children}
      {error && <small className="text-xs text-rose-600 dark:text-rose-400">{error}</small>}
    </label>
  );
}
