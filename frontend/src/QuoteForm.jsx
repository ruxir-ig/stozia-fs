import { useState } from "react";
import { api } from "./api";
import { Field } from "./Field";

const empty = {
  supplier_name: "", unit_price: "", currency_code: "INR",
  lead_time_days: "", payment_terms: "", remarks: "",
};

export default function QuoteForm({ rfqId, currencies, onAdded }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage("");
    try {
      await api.addQuote(rfqId, form);
      setForm({ ...empty, currency_code: form.currency_code });
      setMessage("Quote added.");
      onAdded();
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4">
      <h3 className="card-title">Add a quote</h3>
      {message && <p className={Object.keys(errors).length ? "alert-error" : "alert-success"}>{message}</p>}
      <Field label="Supplier name *" error={errors.supplier_name}>
        <input className="input" value={form.supplier_name} onChange={set("supplier_name")} required maxLength={200} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr]">
        <Field label="Unit price *" error={errors.unit_price}>
          <input className="input" type="number" min="0.01" step="0.01" value={form.unit_price} onChange={set("unit_price")} required />
        </Field>
        <Field label="Currency *" error={errors.currency_code}>
          <select className="input" value={form.currency_code} onChange={set("currency_code")}>
            {currencies.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
          </select>
        </Field>
        <Field label="Lead time (days) *" error={errors.lead_time_days}>
          <input className="input" type="number" min="0" step="1" value={form.lead_time_days} onChange={set("lead_time_days")} required />
        </Field>
      </div>
      <Field label="Payment terms" error={errors.payment_terms}>
        <input className="input" value={form.payment_terms} onChange={set("payment_terms")} maxLength={200} placeholder="e.g. Net 30" />
      </Field>
      <Field label="Remarks" error={errors.remarks}>
        <textarea className="input" rows={2} maxLength={1000} value={form.remarks} onChange={set("remarks")} />
      </Field>
      <button type="submit" className="btn w-full sm:w-auto" disabled={saving}>{saving ? "Saving…" : "Add quote"}</button>
    </form>
  );
}
