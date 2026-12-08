import { useEffect, useState } from "react";
import { api } from "./api";
import RfqForm from "./RfqForm";
import RfqDetail from "./RfqDetail";

export default function App() {
  const [rfqs, setRfqs] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  const loadRfqs = () => api.listRfqs().then(setRfqs).catch((e) => setError(e.message));
  useEffect(() => { loadRfqs(); }, []);

  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:border-r md:border-b-0">
        <div className="mb-5 flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-lg bg-indigo-600 text-sm font-bold text-white">Q</div>
          <div>
            <h1 className="text-base leading-tight font-semibold text-slate-900 dark:text-white">Quote Compare</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">Requests for quotation</p>
          </div>
        </div>
        <button className="btn w-full" onClick={() => { setShowForm(true); setSelectedId(null); }}>
          + New RFQ
        </button>
        {error && <p className="alert-error mt-4">{error}</p>}
        <ul className="mt-5 space-y-1">
          {rfqs.map((r) => {
            const active = r.id === selectedId;
            return (
              <li key={r.id}>
                <button
                  onClick={() => { setSelectedId(r.id); setShowForm(false); }}
                  className={`w-full cursor-pointer rounded-lg px-3 py-2.5 text-left transition ${
                    active ? "bg-indigo-50 dark:bg-indigo-500/15 ring-1 ring-indigo-200 dark:ring-indigo-500/40" : "hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <span className={`block truncate text-sm font-medium ${active ? "text-indigo-700 dark:text-indigo-300" : "text-slate-900 dark:text-white"}`}>
                    {r.item_name}
                  </span>
                  <span className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    {r.quantity.toLocaleString("en-IN")} {r.unit}
                    <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-slate-600 dark:text-slate-300">
                      {r.quote_count} quote{r.quote_count === 1 ? "" : "s"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          {rfqs.length === 0 && <li className="px-3 py-2 text-sm text-slate-500 dark:text-slate-400">No RFQs yet.</li>}
        </ul>
      </aside>
      <main className="mx-auto w-full max-w-6xl p-4 sm:p-8">
        {showForm && (
          <RfqForm
            onCreated={(rfq) => { setShowForm(false); setSelectedId(rfq.id); loadRfqs(); }}
            onCancel={() => setShowForm(false)}
          />
        )}
        {!showForm && selectedId && (
          <RfqDetail key={selectedId} rfqId={selectedId} onChanged={loadRfqs} />
        )}
        {!showForm && !selectedId && (
          <div className="grid h-full min-h-[60vh] place-items-center rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-center">
            <div>
              <p className="font-medium text-slate-700 dark:text-slate-200">No RFQ selected</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Select an RFQ on the left or create a new one.</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
