import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import ComparisonTable from "./ComparisonTable";
import QuoteForm from "./QuoteForm";
import CsvImport from "./CsvImport";

function Stat({ label, children }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-xs text-neutral-500">{label}</dt>
      <dd className="mt-1 text-sm text-white">{children}</dd>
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
  if (!data) return <p className="text-sm text-neutral-500">Loading…</p>;
  const { rfq } = data;

  return (
    <div className="space-y-8">
      <header>
        <p className="font-mono text-xs text-neutral-500">RFQ #{rfq.id}</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight text-white">{rfq.item_name}</h2>
        {rfq.notes && <p className="mt-2 text-sm text-neutral-400">{rfq.notes}</p>}
        <dl className="mt-5 grid divide-y divide-neutral-800 rounded-lg border border-neutral-800 bg-neutral-950 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Stat label="Material / spec">{rfq.material}</Stat>
          <Stat label="Quantity">{rfq.quantity.toLocaleString("en-IN")} {rfq.unit}</Stat>
          <Stat label="Expected delivery">{rfq.expected_date}</Stat>
        </dl>
      </header>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-white">Quote comparison</h3>
          <label className="flex items-center gap-2 text-sm text-neutral-400">
            Show totals in
            <select className="input w-auto" value={currency} onChange={(e) => setCurrency(e.target.value)}>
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
