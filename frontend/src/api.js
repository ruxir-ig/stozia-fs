const BASE = "http://localhost:8000";

export class ApiError extends Error {
  constructor(message, fieldErrors = {}, rowErrors = []) {
    super(message);
    this.fieldErrors = fieldErrors;
    this.rowErrors = rowErrors;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(BASE + path, options);
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running on port 8000?");
  }
  const body = await res.json().catch(() => null);
  if (res.ok) return body;

  const detail = body?.detail;
  if (Array.isArray(detail)) {
    // Pydantic validation errors: map each one to its field
    const fieldErrors = {};
    for (const e of detail) {
      fieldErrors[e.loc[e.loc.length - 1]] = e.msg.replace(/^Value error, /, "");
    }
    throw new ApiError("Please fix the highlighted fields.", fieldErrors);
  }
  if (detail && typeof detail === "object") {
    throw new ApiError(detail.message, {}, detail.errors || []); // CSV import errors
  }
  throw new ApiError(detail || `Request failed (${res.status})`);
}

const json = (method, data) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});

export const api = {
  listRfqs: () => request("/rfqs"),
  createRfq: (data) => request("/rfqs", json("POST", data)),
  listCurrencies: () => request("/currencies"),
  addQuote: (rfqId, data) => request(`/rfqs/${rfqId}/quotes`, json("POST", data)),
  comparison: (rfqId, currency) => request(`/rfqs/${rfqId}/comparison?currency=${currency}`),
  importQuotes: (rfqId, file) => {
    const fd = new FormData();
    fd.append("file", file);
    return request(`/rfqs/${rfqId}/quotes/import`, { method: "POST", body: fd });
  },
};
