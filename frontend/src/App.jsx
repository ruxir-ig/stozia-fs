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
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="border-b border-neutral-800 p-4 md:border-r md:border-b-0">
        <div className="mb-5 flex items-center gap-2.5 px-1">
          <div className="grid size-7 place-items-center rounded-md bg-white text-xs font-bold text-black">Q</div>
          <h1 className="text-sm font-semibold text-white">Quote Compare</h1>
        </div>
        <button className="btn w-full" onClick={() => { setShowForm(true); setSelectedId(null); }}>
          New RFQ
        </button>
        {error && <p className="alert-error mt-4">{error}</p>}
        <p className="mt-6 mb-2 px-2 text-xs font-medium text-neutral-500">Requests for quotation</p>
        <ul className="space-y-0.5">
          {rfqs.map((r) => {
            const active = r.id === selectedId;
            return (
              <li key={r.id}>
                <button
                  onClick={() => { setSelectedId(r.id); setShowForm(false); }}
                  className={`w-full cursor-pointer rounded-md px-2 py-2 text-left transition ${
                    active ? "bg-neutral-900" : "hover:bg-neutral-900/60"
                  }`}
                >
                  <span className={`block truncate text-sm ${active ? "text-white" : "text-neutral-300"}`}>
                    {r.item_name}
                  </span>
                  <span className="mt-0.5 block text-xs text-neutral-500">
                    {r.quantity.toLocaleString("en-IN")} {r.unit} · {r.quote_count} quote{r.quote_count === 1 ? "" : "s"}
                  </span>
                </button>
              </li>
            );
          })}
          {rfqs.length === 0 && <li className="px-2 py-2 text-sm text-neutral-500">No RFQs yet.</li>}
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
          <div className="grid h-full min-h-[60vh] place-items-center rounded-lg border border-dashed border-neutral-800 text-center">
            <div>
              <p className="text-sm font-medium text-white">No RFQ selected</p>
              <p className="mt-1 text-sm text-neutral-500">Select an RFQ on the left or create a new one.</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
