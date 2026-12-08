import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import ComparisonTable from "./ComparisonTable";
import QuoteForm from "./QuoteForm";
import CsvImport from "./CsvImport";

function Stat({ label, children }) {
  return (
    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 px-4 py-3">
      <dt className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400 uppercase">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-slate-900 dark:text-white">{children}</dd>
    </div>
  );
}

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

  if (error) return <p className="alert-error">{error}</p>;
  if (!data) return <p className="text-sm text-slate-500 dark:text-slate-400">Loading…</p>;
  const { rfq } = data;

  return (
    <div className="space-y-6">
      <section className="card">
        <p className="text-xs font-medium tracking-wide text-indigo-600 dark:text-indigo-400 uppercase">RFQ #{rfq.id}</p>
        <h2 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">{rfq.item_name}</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          <Stat label="Material / spec">{rfq.material}</Stat>
          <Stat label="Quantity">{rfq.quantity.toLocaleString("en-IN")} {rfq.unit}</Stat>
          <Stat label="Expected delivery">{rfq.expected_date}</Stat>
        </dl>
        {rfq.notes && <p className="mt-4 text-sm text-slate-600 dark:text-slate-300"><span className="font-medium text-slate-700 dark:text-slate-200">Notes: </span>{rfq.notes}</p>}
      </section>

      <section className="card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="card-title">Quote comparison</h3>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            Show totals in
            <select className="input w-auto py-1.5" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {currencies.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
          </label>
        </div>
        <ComparisonTable data={data} />
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <QuoteForm rfqId={rfqId} currencies={currencies} onAdded={refresh} />
        <CsvImport rfqId={rfqId} onImported={refresh} />
      </div>
    </div>
  );
}
