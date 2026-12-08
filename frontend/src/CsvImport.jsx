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
        <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Columns: <code className="text-slate-700 dark:text-slate-200">supplier_name, unit_price, currency_code, lead_time_days, payment_terms, remarks</code>.
          The first four are required. If any row has a problem, nothing is imported.
        </p>
      </div>
      <label className="block cursor-pointer rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 px-4 py-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10">
        <span className="block text-sm font-medium text-slate-700 dark:text-slate-200">{file ? file.name : "Choose a .csv file"}</span>
        <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{file ? "Click to choose a different file" : "Click to browse"}</span>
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
          <p className="font-medium">{error.message}</p>
          {error.rows.length > 0 && (
            <div className="overflow-x-auto rounded-md border border-rose-200 dark:border-rose-500/30 bg-white dark:bg-slate-900">
              <table className="min-w-full text-xs">
                <thead className="bg-rose-50 dark:bg-rose-500/10 text-left text-rose-800 dark:text-rose-200">
                  <tr><th className="px-3 py-2">Row</th><th className="px-3 py-2">Column</th><th className="px-3 py-2">Problem</th></tr>
                </thead>
                <tbody className="divide-y divide-rose-100 dark:divide-rose-500/20 text-slate-700 dark:text-slate-200">
                  {error.rows.map((r, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2 font-medium tabular-nums">{r.row}</td>
                      <td className="px-3 py-2"><code>{r.field || "–"}</code></td>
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
