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
    <div className="layout">
      <aside>
        <h1>RFQs</h1>
        <button onClick={() => { setShowForm(true); setSelectedId(null); }}>+ New RFQ</button>
        {error && <p className="error">{error}</p>}
        <ul className="rfq-list">
          {rfqs.map((r) => (
            <li
              key={r.id}
              className={r.id === selectedId ? "active" : ""}
              onClick={() => { setSelectedId(r.id); setShowForm(false); }}
            >
              <strong>{r.item_name}</strong>
              <span>{r.quantity} {r.unit} · {r.quote_count} quote(s)</span>
            </li>
          ))}
          {rfqs.length === 0 && <li className="muted">No RFQs yet.</li>}
        </ul>
      </aside>
      <main>
        {showForm && (
          <RfqForm
            onCreated={(rfq) => { setShowForm(false); setSelectedId(rfq.id); loadRfqs(); }}
            onCancel={() => setShowForm(false)}
          />
        )}
        {!showForm && selectedId && (
          <RfqDetail key={selectedId} rfqId={selectedId} onChanged={loadRfqs} />
        )}
        {!showForm && !selectedId && <p className="muted">Select an RFQ or create a new one.</p>}
      </main>
    </div>
  );
}
