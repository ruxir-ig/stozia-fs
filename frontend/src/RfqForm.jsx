import { useState } from "react";
import { api } from "./api";
import { Field } from "./Field";

const empty = { item_name: "", material: "", quantity: "", unit: "pcs", expected_date: "", notes: "" };

export default function RfqForm({ onCreated, onCancel }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage("");
    try {
      onCreated(await api.createRfq(form)); // the backend parses and validates every field
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950">
      <div className="space-y-4 p-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-white">New RFQ</h2>
          <p className="mt-1 text-sm text-neutral-400">Describe what you want suppliers to quote for.</p>
        </div>
        {message && <p className="alert-error">{message}</p>}
        <Field label="Item name *" error={errors.item_name}>
          <input className="input" value={form.item_name} onChange={set("item_name")} required maxLength={200} placeholder="M8 Hex Bolt" />
        </Field>
        <Field label="Material / specification *" error={errors.material}>
          <input className="input" value={form.material} onChange={set("material")} required maxLength={200} placeholder="Steel grade 8.8, zinc plated" />
        </Field>
        <div className="flex flex-col gap-4 sm:flex-row">
          <Field label="Quantity *" error={errors.quantity}>
            <input className="input" type="number" min="1" step="1" value={form.quantity} onChange={set("quantity")} required />
          </Field>
          <Field label="Unit" error={errors.unit}>
            <select className="input" value={form.unit} onChange={set("unit")}>
              <option value="pcs">pcs</option>
            </select>
          </Field>
          <Field label="Expected delivery *" error={errors.expected_date}>
            <input className="input" type="date" min={today} value={form.expected_date} onChange={set("expected_date")} required />
          </Field>
        </div>
        <Field label="Notes" error={errors.notes}>
          <textarea className="input" rows={3} maxLength={1000} value={form.notes} onChange={set("notes")} />
        </Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-neutral-800 bg-black/40 px-6 py-3">
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn" disabled={saving}>{saving ? "Saving…" : "Create RFQ"}</button>
      </div>
    </form>
  );
}
