const money = (value, code) =>
  `${code} ${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function ComparisonTable({ data }) {
  const { quotes, display_currency, best_quote_ids, rates_as_of } = data;
  if (quotes.length === 0) {
    return (
      <div className="rounded-lg border-2 border-dashed border-slate-200 dark:border-slate-800 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
        No quotes yet. Add one below or import a CSV.
      </div>
    );
  }
  const tie = best_quote_ids.length > 1;
  const th = "px-4 py-3 text-left text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase whitespace-nowrap";
  const td = "px-4 py-3 whitespace-nowrap";

  return (
    <>
      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/50">
            <tr>
              <th className={th}>Supplier</th>
              <th className={`${th} text-right`}>Unit price</th>
              <th className={`${th} text-right`}>Total (quoted)</th>
              <th className={`${th} text-right`}>Total ({display_currency})</th>
              <th className={`${th} text-right`}>Lead time</th>
              <th className={th}>Payment terms</th>
              <th className={th}>Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
            {quotes.map((q) => (
              <tr key={q.id} className={q.is_best ? "bg-emerald-50/70 dark:bg-emerald-500/10" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"}>
                <td className={`${td} font-medium text-slate-900 dark:text-white ${q.is_best ? "border-l-4 border-emerald-500" : "border-l-4 border-transparent"}`}>
                  {q.supplier_name}
                  {q.is_best && (
                    <span className="ml-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                      {tie ? "Tied best" : "Best"}
                    </span>
                  )}
                </td>
                <td className={`${td} text-right text-slate-600 dark:text-slate-300 tabular-nums`}>{money(q.unit_price, q.currency_code)}</td>
                <td className={`${td} text-right text-slate-600 dark:text-slate-300 tabular-nums`}>{money(q.total_price, q.currency_code)}</td>
                <td className={`${td} text-right font-semibold tabular-nums ${q.is_best ? "text-emerald-700 dark:text-emerald-400" : "text-slate-900 dark:text-white"}`}>
                  {money(q.total_in_display, display_currency)}
                </td>
                <td className={`${td} text-right text-slate-600 dark:text-slate-300 tabular-nums`}>{q.lead_time_days} days</td>
                <td className={`${td} text-slate-600 dark:text-slate-300`}>{q.payment_terms || "–"}</td>
                <td className="min-w-48 px-4 py-3 text-slate-500 dark:text-slate-400">{q.remarks || "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        Total = unit price × RFQ quantity. Sorted by total in {display_currency}; equal totals are
        ordered by lead time. Only each supplier's latest quote is shown.
        {rates_as_of && ` Exchange rates as of ${rates_as_of.slice(0, 10)}.`}
      </p>
    </>
  );
}
