const money = (value, code) =>
  `${code} ${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function ComparisonTable({ data }) {
  const { quotes, display_currency, best_quote_ids, rates_as_of } = data;
  if (quotes.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-neutral-800 py-12 text-center text-sm text-neutral-500">
        No quotes yet. Add one below or import a CSV.
      </div>
    );
  }
  const tie = best_quote_ids.length > 1;
  const th = "px-4 py-2.5 text-left text-xs font-medium text-neutral-500 whitespace-nowrap";
  const td = "px-4 py-3 whitespace-nowrap";

  return (
    <>
      <div className="overflow-x-auto rounded-lg border border-neutral-800">
        <table className="min-w-full divide-y divide-neutral-800 text-sm">
          <thead className="bg-neutral-950">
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
          <tbody className="divide-y divide-neutral-800 bg-black">
            {quotes.map((q) => (
              <tr key={q.id} className={q.is_best ? "bg-white/[0.04]" : "hover:bg-neutral-950"}>
                <td className={`${td} border-l-2 ${q.is_best ? "border-white" : "border-transparent"} text-white`}>
                  {q.supplier_name}
                  {q.is_best && (
                    <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-black">
                      {tie ? "Tied best" : "Best"}
                    </span>
                  )}
                </td>
                <td className={`${td} text-right font-mono text-[13px] text-neutral-400`}>{money(q.unit_price, q.currency_code)}</td>
                <td className={`${td} text-right font-mono text-[13px] text-neutral-400`}>{money(q.total_price, q.currency_code)}</td>
                <td className={`${td} text-right font-mono text-[13px] font-medium text-white`}>
                  {money(q.total_in_display, display_currency)}
                </td>
                <td className={`${td} text-right text-neutral-400`}>{q.lead_time_days} days</td>
                <td className={`${td} text-neutral-400`}>{q.payment_terms || "–"}</td>
                <td className="min-w-48 px-4 py-3 text-neutral-500">{q.remarks || "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-neutral-500">
        Total = unit price × RFQ quantity. Sorted by total in {display_currency}; equal totals are
        ordered by lead time. Only each supplier's latest quote is shown.
        {rates_as_of && ` Exchange rates as of ${rates_as_of.slice(0, 10)}.`}
      </p>
    </>
  );
}
