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
    <form onSubmit={submit} className="card">
      <h2>New RFQ</h2>
      {message && <p className="error">{message}</p>}
      <Field label="Item name *" error={errors.item_name}>
        <input value={form.item_name} onChange={set("item_name")} required maxLength={200} />
      </Field>
      <Field label="Material / specification *" error={errors.material}>
        <input value={form.material} onChange={set("material")} required maxLength={200} />
      </Field>
      <div className="row">
        <Field label="Quantity *" error={errors.quantity}>
          <input type="number" min="1" step="1" value={form.quantity} onChange={set("quantity")} required />
        </Field>
        <Field label="Unit" error={errors.unit}>
          <select value={form.unit} onChange={set("unit")}>
            <option value="pcs">pcs</option>
          </select>
        </Field>
        <Field label="Expected delivery *" error={errors.expected_date}>
          <input type="date" min={today} value={form.expected_date} onChange={set("expected_date")} required />
        </Field>
      </div>
      <Field label="Notes" error={errors.notes}>
        <textarea rows={3} maxLength={1000} value={form.notes} onChange={set("notes")} />
      </Field>
      <div className="actions">
        <button type="submit" disabled={saving}>{saving ? "Saving…" : "Create RFQ"}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
