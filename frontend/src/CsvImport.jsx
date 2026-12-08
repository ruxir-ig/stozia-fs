import { useState } from "react";
import { api } from "./api";

export default function CsvImport({ rfqId, onImported }) {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [inputKey, setInputKey] = useState(0); // changing the key clears the file input

  async function upload() {
    if (!file) return;
    setBusy(true);
    setResult("");
    setError(null);
    try {
      const res = await api.importQuotes(rfqId, file);
      setResult(`Imported ${res.imported} quote(s).`);
      setFile(null);
      setInputKey((k) => k + 1);
      onImported();
    } catch (e) {
      setError({ message: e.message, rows: e.rowErrors || [] });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <h3>Import quotes from CSV</h3>
      <p className="muted small">
        Columns: supplier_name, unit_price, currency_code, lead_time_days, payment_terms, remarks.
        The first four are required. If any row has a problem, nothing is imported.
      </p>
      <input key={inputKey} type="file" accept=".csv" onChange={(e) => setFile(e.target.files[0] || null)} />
      <button onClick={upload} disabled={!file || busy}>{busy ? "Importing…" : "Import"}</button>
      {result && <p className="success">{result}</p>}
      {error && (
        <div className="error-box">
          <p>{error.message}</p>
          {error.rows.length > 0 && (
            <table className="small">
              <thead><tr><th>Row</th><th>Column</th><th>Problem</th></tr></thead>
              <tbody>
                {error.rows.map((r, i) => (
                  <tr key={i}><td>{r.row}</td><td>{r.field || "-"}</td><td>{r.message}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}
