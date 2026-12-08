import csv
import io

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from .currency import convert_minor, from_minor, to_minor
from .database import get_db
from .models import Currency, Item, Quote, Rfq, Supplier
from .schemas import Comparison, QuoteCreate, QuoteRow, RfqCreate, RfqOut

router = APIRouter()


def rfq_out(rfq: Rfq) -> RfqOut:
    return RfqOut(
        id=rfq.id,
        item_name=rfq.item.name,
        material=rfq.item.material,
        quantity=rfq.quantity,
        unit=rfq.unit,
        expected_date=rfq.expected_date,
        notes=rfq.notes,
        created_at=rfq.created_at,
        quote_count=len(rfq.quotes),
    )


def get_rfq_or_404(db: Session, rfq_id: int) -> Rfq:
    rfq = db.get(Rfq, rfq_id)
    if rfq is None:
        raise HTTPException(status_code=404, detail=f"RFQ {rfq_id} not found")
    return rfq


def add_quote(db: Session, rfq: Rfq, data: QuoteCreate) -> Quote:
    """Add a quote to the session without committing. Used by the form and by CSV import."""
    supplier = db.scalar(select(Supplier).where(Supplier.name == data.supplier_name))
    if supplier is None:
        supplier = Supplier(name=data.supplier_name)
        db.add(supplier)
        db.flush()  # so the next lookup in the same transaction finds this supplier
    quote = Quote(
        rfq=rfq,
        supplier=supplier,
        unit_price=to_minor(data.unit_price),
        currency_code=data.currency_code,
        lead_time_days=data.lead_time_days,
        payment_terms=data.payment_terms,
        remarks=data.remarks,
    )
    db.add(quote)
    return quote


@router.get("/currencies")
def list_currencies(db: Session = Depends(get_db)):
    rows = db.scalars(select(Currency).order_by(Currency.code)).all()
    return [{"code": c.code, "per_usd": c.per_usd, "fetched_at": c.fetched_at} for c in rows]


@router.post("/rfqs", response_model=RfqOut, status_code=201)
def create_rfq(data: RfqCreate, db: Session = Depends(get_db)):
    item = db.scalar(
        select(Item).where(Item.name == data.item_name, Item.material == data.material)
    )
    if item is None:
        item = Item(name=data.item_name, material=data.material)
        db.add(item)
    rfq = Rfq(
        item=item,
        quantity=data.quantity,
        unit=data.unit,
        expected_date=data.expected_date,
        notes=data.notes,
    )
    db.add(rfq)
    db.commit()
    db.refresh(rfq)
    return rfq_out(rfq)


@router.get("/rfqs", response_model=list[RfqOut])
def list_rfqs(db: Session = Depends(get_db)):
    rfqs = db.scalars(select(Rfq).order_by(Rfq.id.desc())).all()
    return [rfq_out(r) for r in rfqs]


@router.get("/rfqs/{rfq_id}", response_model=RfqOut)
def get_rfq(rfq_id: int, db: Session = Depends(get_db)):
    return rfq_out(get_rfq_or_404(db, rfq_id))


@router.post("/rfqs/{rfq_id}/quotes", status_code=201)
def create_quote(rfq_id: int, data: QuoteCreate, db: Session = Depends(get_db)):
    rfq = get_rfq_or_404(db, rfq_id)
    quote = add_quote(db, rfq, data)
    db.commit()
    return {"id": quote.id}


@router.get("/rfqs/{rfq_id}/comparison", response_model=Comparison)
def compare_quotes(rfq_id: int, currency: str = "INR", db: Session = Depends(get_db)):
    currency = currency.upper()
    rfq = get_rfq_or_404(db, rfq_id)
    rates = {c.code: c for c in db.scalars(select(Currency)).all()}
    if currency not in rates:
        raise HTTPException(status_code=422, detail=f"Unknown display currency '{currency}'")

    # Latest quote per supplier: rfq.quotes is ordered by id, so later quotes overwrite earlier ones.
    latest: dict[int, Quote] = {}
    for q in rfq.quotes:
        latest[q.supplier_id] = q

    rows = []
    for q in latest.values():
        total_minor = q.unit_price * rfq.quantity
        display_minor = convert_minor(
            total_minor, rates[q.currency_code].per_usd, rates[currency].per_usd
        )
        rows.append((display_minor, q, total_minor))

    # Cheapest first; on equal totals, the faster lead time comes first.
    rows.sort(key=lambda r: (r[0], r[1].lead_time_days))
    best_total = rows[0][0] if rows else None
    best_ids = [q.id for d, q, _ in rows if d == best_total]

    return Comparison(
        rfq=rfq_out(rfq),
        display_currency=currency,
        rates_as_of=min((c.fetched_at for c in rates.values()), default=None),
        quotes=[
            QuoteRow(
                id=q.id,
                supplier_name=q.supplier.name,
                unit_price=from_minor(q.unit_price),
                currency_code=q.currency_code,
                total_price=from_minor(total_minor),
                total_in_display=from_minor(d),
                lead_time_days=q.lead_time_days,
                payment_terms=q.payment_terms,
                remarks=q.remarks,
                created_at=q.created_at,
                is_best=q.id in best_ids,
            )
            for d, q, total_minor in rows
        ],
        best_quote_ids=best_ids,
    )


CSV_COLUMNS = ["supplier_name", "unit_price", "currency_code", "lead_time_days", "payment_terms", "remarks"]
REQUIRED_COLUMNS = {"supplier_name", "unit_price", "currency_code", "lead_time_days"}
MAX_ROWS = 500


@router.post("/rfqs/{rfq_id}/quotes/import")
def import_quotes(rfq_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Import quotes from a CSV. All rows must be valid, or nothing is saved."""
    rfq = get_rfq_or_404(db, rfq_id)

    def fail(message: str, errors: list | None = None):
        raise HTTPException(status_code=422, detail={"message": message, "errors": errors or []})

    if not (file.filename or "").lower().endswith(".csv"):
        fail("Please upload a .csv file.")
    try:
        text = file.file.read().decode("utf-8-sig")  # utf-8-sig also handles Excel's BOM
    except UnicodeDecodeError:
        fail("The file is not UTF-8 text. In Excel, save it as 'CSV UTF-8'.")

    reader = csv.DictReader(io.StringIO(text))
    headers = [h.strip() for h in (reader.fieldnames or [])]
    missing = REQUIRED_COLUMNS - set(headers)
    if missing:
        fail(f"Missing required column(s): {', '.join(sorted(missing))}. "
             f"Expected columns: {', '.join(CSV_COLUMNS)}.")
    reader.fieldnames = headers

    rows = list(reader)
    if not rows:
        fail("The file has a header but no data rows.")
    if len(rows) > MAX_ROWS:
        fail(f"Too many rows ({len(rows)}). The limit is {MAX_ROWS}.")

    errors, valid = [], []
    for row_no, row in enumerate(rows, start=2):  # row 1 is the header, like in a spreadsheet
        if None in row:
            errors.append({"row": row_no, "field": None, "message": "Row has more values than the header."})
            continue
        if all(not (v or "").strip() for v in row.values()):
            continue  # skip blank lines such as ",,,,,"
        data = {k: v for k, v in row.items() if k in CSV_COLUMNS}
        try:
            valid.append(QuoteCreate(**data))
        except ValidationError as e:
            for err in e.errors():
                errors.append({
                    "row": row_no,
                    "field": ".".join(str(p) for p in err["loc"]),
                    "message": err["msg"].removeprefix("Value error, "),
                })

    if errors:
        fail(f"{len(errors)} problem(s) found. No quotes were imported.", errors)

    for data in valid:
        add_quote(db, rfq, data)
    db.commit()
    return {"imported": len(valid)}
