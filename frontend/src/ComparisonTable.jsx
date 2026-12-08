const money = (value, code) =>
  `${code} ${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function ComparisonTable({ data }) {
  const { quotes, display_currency, best_quote_ids, rates_as_of } = data;
  if (quotes.length === 0) {
    return <p className="muted">No quotes yet. Add one below or import a CSV.</p>;
  }
  const tie = best_quote_ids.length > 1;

  return (
    <>
      <table>
        <thead>
          <tr>
            <th>Supplier</th>
            <th>Unit price</th>
            <th>Total (quoted)</th>
            <th>Total ({display_currency})</th>
            <th>Lead time</th>
            <th>Payment terms</th>
            <th>Remarks</th>
          </tr>
        </thead>
        <tbody>
          {quotes.map((q) => (
            <tr key={q.id} className={q.is_best ? "best" : ""}>
              <td>
                {q.supplier_name}
                {q.is_best && <span className="badge">{tie ? "Tied best" : "Best"}</span>}
              </td>
              <td>{money(q.unit_price, q.currency_code)}</td>
              <td>{money(q.total_price, q.currency_code)}</td>
              <td><strong>{money(q.total_in_display, display_currency)}</strong></td>
              <td>{q.lead_time_days} days</td>
              <td>{q.payment_terms || "-"}</td>
              <td>{q.remarks || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        Total = unit price × RFQ quantity. Sorted by total in {display_currency}; equal totals are
        ordered by lead time. Only each supplier's latest quote is shown.
        {rates_as_of && ` Exchange rates as of ${rates_as_of.slice(0, 10)}.`}
      </p>
    </>
  );
}
