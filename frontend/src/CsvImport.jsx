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
    <section className="card space-y-4">
      <div>
        <h3 className="card-title">Import quotes from CSV</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
          Columns: <code className="font-mono text-neutral-300">supplier_name, unit_price, currency_code, lead_time_days, payment_terms, remarks</code>.
          The first four are required. If any row has a problem, nothing is imported.
        </p>
      </div>
      <label className="block cursor-pointer rounded-md border border-dashed border-neutral-700 px-4 py-6 text-center transition hover:border-neutral-500 hover:bg-neutral-900/50">
        <span className="block text-sm text-white">{file ? file.name : "Choose a .csv file"}</span>
        <span className="mt-1 block text-xs text-neutral-500">{file ? "Click to choose a different file" : "Click to browse"}</span>
        <input
          key={inputKey}
          type="file"
          accept=".csv"
          className="sr-only"
          onChange={(e) => setFile(e.target.files[0] || null)}
        />
      </label>
      <button className="btn w-full" onClick={upload} disabled={!file || busy}>{busy ? "Importing…" : "Import"}</button>
      {result && <p className="alert-success">{result}</p>}
      {error && (
        <div className="alert-error space-y-2">
          <p>{error.message}</p>
          {error.rows.length > 0 && (
            <div className="overflow-x-auto rounded-md border border-neutral-800 bg-black">
              <table className="min-w-full text-xs">
                <thead className="text-left text-neutral-500">
                  <tr><th className="px-3 py-2 font-medium">Row</th><th className="px-3 py-2 font-medium">Column</th><th className="px-3 py-2 font-medium">Problem</th></tr>
                </thead>
                <tbody className="divide-y divide-neutral-800 text-neutral-300">
                  {error.rows.map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2 font-mono">{r.row}</td>
                      <td className="px-3 py-2 font-mono">{r.field || "–"}</td>
                      <td className="px-3 py-2">{r.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
