# Supplier Quote Comparison Tool

A small full-stack app for procurement users: create an RFQ (request for quotation), add supplier quotes by hand or from a CSV file, and compare them in one table with the lowest total price highlighted.

**Stack:** FastAPI, SQLAlchemy 2, SQLite (backend) · React with Vite and Tailwind CSS, run with Bun (frontend)

## Setup

**Requirements:** Python 3.12 or newer, [Bun](https://bun.sh) 1.2 or newer. Node.js is not needed.

```bash
git clone https://github.com/ruxir-ig/stozia-fs.git
cd stozia-fs
```

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt  # or: uv pip install -r requirements.txt
python -m app.seed               # optional: reset the database and load demo data
uvicorn app.main:app --reload
```

The API runs at http://localhost:8000. Interactive API docs are at http://localhost:8000/docs.
Start uvicorn from inside `backend/`, because the database file `rfq.db` is created in the current folder.

### Frontend

```bash
cd frontend
bun install
bun run dev
```

Open http://localhost:5173.
`frontend/bunfig.toml` makes `bun run` start Vite on the Bun runtime, so Node.js does not have to be installed.

## Using the app

1. Click **+ New RFQ** and enter the item, material or specification, quantity, expected delivery date, and notes.
2. Open the RFQ and add quotes with the form, or import them from a CSV file.
3. The comparison table shows each supplier's latest quote, sorted by total price. The cheapest quote is highlighted.
4. Use **Show totals in** to view all totals in one currency.

The demo data (`python -m app.seed`) contains three RFQs. One of them has no quotes, so you can try the CSV import on it.

## CSV import

Sample files are in `sample_data/`:
- `sample_quotes.csv`: valid quotes, including two suppliers that tie for the lowest price.
- `sample_quotes_with_errors.csv`: one valid row and four invalid rows, to show the error messages.

### Format

The first row is a header. Column order does not matter, and extra columns are ignored.

| Column | Required | Rules |
|---|---|---|
| `supplier_name` | Yes | 1 to 200 characters. Matched to existing suppliers ignoring case. |
| `unit_price` | Yes | Greater than 0, at most 2 decimal places, such as `4.75` |
| `currency_code` | Yes | One of `USD`, `INR`, `EUR`, `GBP`, `CNY` (case does not matter) |
| `lead_time_days` | Yes | Whole number, 0 or more |
| `payment_terms` | No | Up to 200 characters |
| `remarks` | No | Up to 1000 characters |

Values that contain commas must be in double quotes, as in standard CSV. The file must be UTF-8. Excel's "CSV UTF-8" format works, including its byte order mark.

### Validation and errors

- **All or nothing:** every row is validated first. If any row has a problem, nothing is imported, so a failed import never leaves half the data saved. The user fixes the file and uploads it again.
- **File-level checks:** the file must be a `.csv`, be UTF-8 text, contain all required columns, have at least one data row, and have at most 500 rows.
- **Row-level errors** are listed in a table under the upload button, with the row number, column, and problem. Row numbers match spreadsheet row numbers (the header is row 1).
- Rows are validated by the same Pydantic model (`QuoteCreate`) as the quote form, so both paths follow the same rules.

## Data model

| Table | Purpose |
|---|---|
| `items` | What is being bought: name and material/specification |
| `rfqs` | The buyer's request: item, quantity, unit, expected delivery date, notes |
| `suppliers` | Supplier names, unique ignoring case |
| `quotes` | One supplier's answer to one RFQ: unit price, currency, lead time, payment terms, remarks |
| `currencies` | Exchange rate for each currency, as units per 1 USD |

Each fact is stored with whoever decides it. The buyer decides the item, quantity, and delivery date, so those are on the RFQ. The supplier decides the price, currency, lead time, and terms, so those are on the quote. One RFQ has many quotes.

**Money is stored as integers in the smallest unit** (₹4.75 is stored as `475` paise) to avoid floating point errors. The API accepts and returns normal decimal prices. All conversion happens in `app/currency.py`.

## Comparison logic

For each RFQ (`GET /rfqs/{id}/comparison?currency=INR`):

1. Take each supplier's **latest** quote. Earlier quotes stay in the database as history.
2. **Total price = unit price × RFQ quantity**, in the quote's own currency.
3. Convert every total to the display currency using the stored rates, rounding once at the end.
4. Sort by converted total. Equal totals are ordered by shorter lead time.
5. Mark every quote with the lowest total as best. If several quotes tie, all of them are highlighted.

Totals are calculated when the comparison is requested and are never stored. A stored total could become wrong if the quantity or a rate changed.

## API

| Method | Path | Description |
|---|---|---|
| GET | `/rfqs` | List RFQs |
| POST | `/rfqs` | Create an RFQ |
| GET | `/rfqs/{id}` | Get one RFQ |
| POST | `/rfqs/{id}/quotes` | Add a quote |
| POST | `/rfqs/{id}/quotes/import` | Import quotes from a CSV file |
| GET | `/rfqs/{id}/comparison?currency=INR` | Compare quotes |
| GET | `/currencies` | List currencies and rates |

Invalid input returns `422` with field-level messages. A missing RFQ returns `404`.

## Assumptions

- Each RFQ is for one item. Items are reused when the name and material match exactly.
- Quantity is a whole number of pieces (`pcs`). Other units such as kg would need decimal quantities.
- Prices have at most 2 decimal places. This is not true for every currency (for example JPY has none), so the supported currency list was chosen to fit it.
- The expected delivery date cannot be in the past.
- A supplier can quote again after negotiation. Only the latest quote from each supplier is compared.
- Supplier names are matched ignoring case, so "Tata Steel" and "tata steel" are the same supplier.
- Single user, no authentication, as the assignment says.

## Tradeoffs

- **Fixed exchange rates instead of a live API.** Rates are approximate values seeded at startup. This keeps the app working offline and keeps comparisons stable. The `currencies` table stores `fetched_at`, so a job that refreshes rates from an API can be added without changing the schema.
- **`create_all` instead of migrations.** Tables are created on startup. Changing a model requires deleting `rfq.db`. A real project would use Alembic.
- **All-or-nothing CSV import.** This is simpler and safer, but one bad row blocks the whole file.
- **CSV only.** Excel users can export to CSV. PDF parsing was out of scope.
- **No edit or delete** for RFQs and quotes in this version.
- **No client-side routing.** The frontend uses component state to keep it small.

## Possible improvements

- Refresh exchange rates from a live API, with the stored rates as a fallback.
- Edit and delete RFQs and quotes.
- Show the full quote history for each supplier.
- Support other units (kg, m, L).
- Import from Excel files directly.
- Automated tests for validation, comparison, and CSV import.

## Project structure

```
backend/
  app/
    main.py         # app setup, CORS, table creation
    database.py     # engine, session, foreign key pragma
    models.py       # SQLAlchemy tables
    schemas.py      # Pydantic validation and response models
    routes.py       # API endpoints, comparison, CSV import
    currency.py     # money conversion and seed rates
    seed.py         # demo data
  requirements.txt
frontend/
  src/              # React components and API client
  bunfig.toml       # run scripts on the Bun runtime
sample_data/        # sample CSV files
```

## AI usage

AI was used to build this project.
