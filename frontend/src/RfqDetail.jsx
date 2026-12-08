import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import ComparisonTable from "./ComparisonTable";
import QuoteForm from "./QuoteForm";
import CsvImport from "./CsvImport";

export default function RfqDetail({ rfqId, onChanged }) {
  const [currencies, setCurrencies] = useState([]);
  const [currency, setCurrency] = useState("INR");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.listCurrencies().then(setCurrencies).catch((e) => setError(e.message));
  }, []);

  const load = useCallback(() => {
    api.comparison(rfqId, currency)
      .then((d) => { setData(d); setError(""); })
      .catch((e) => setError(e.message));
  }, [rfqId, currency]);
  useEffect(() => { load(); }, [load]);

  const refresh = () => { load(); onChanged(); };

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  const { rfq } = data;

  return (
    <div>
      <section className="card">
        <h2>{rfq.item_name}</h2>
        <dl className="details">
          <dt>Material / spec</dt><dd>{rfq.material}</dd>
          <dt>Quantity</dt><dd>{rfq.quantity} {rfq.unit}</dd>
          <dt>Expected delivery</dt><dd>{rfq.expected_date}</dd>
          {rfq.notes && (<><dt>Notes</dt><dd>{rfq.notes}</dd></>)}
        </dl>
      </section>

      <section className="card">
        <div className="table-header">
          <h3>Quote comparison</h3>
          <label>
            Show totals in{" "}
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {currencies.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
          </label>
        </div>
        <ComparisonTable data={data} />
      </section>

      <div className="two-col">
        <QuoteForm rfqId={rfqId} currencies={currencies} onAdded={refresh} />
        <CsvImport rfqId={rfqId} onImported={refresh} />
      </div>
    </div>
  );
}
