"""Reset the database and load demo data.

Run from backend/:  python -m app.seed
"""
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import select

from . import models
from .currency import SEED_RATES
from .database import Base, SessionLocal, engine
from .routes import add_quote, create_rfq
from .schemas import QuoteCreate, RfqCreate


def seed_currencies() -> None:
    with SessionLocal() as db:
        existing = set(db.scalars(select(models.Currency.code)))
        for code, rate in SEED_RATES.items():
            if code not in existing:
                db.add(models.Currency(code=code, per_usd=rate))
        db.commit()


def demo_data():
    in_days = lambda n: date.today() + timedelta(days=n)  # noqa: E731
    q = lambda name, price, cur, days, terms=None, remarks=None: QuoteCreate(  # noqa: E731
        supplier_name=name, unit_price=Decimal(price), currency_code=cur,
        lead_time_days=days, payment_terms=terms, remarks=remarks,
    )
    return [
        (
            RfqCreate(item_name="M8 Hex Bolt", material="Steel grade 8.8, zinc plated",
                      quantity=5000, expected_date=in_days(30), notes="Packed in boxes of 500"),
            [
                q("Tata Steel", "4.75", "INR", 14, "Net 30"),
                q("Bharat Fasteners", "4.90", "INR", 21, "50% advance"),
                q("Shenzhen Bolt Co", "0.05", "USD", 35, "Letter of credit", "Sea freight included"),
                q("Euro Fix GmbH", "0.05", "EUR", 28, "Net 45"),
                # A revised quote from the same supplier: only this latest one is compared
                q("Bharat Fasteners", "4.55", "INR", 21, "50% advance", "Revised after negotiation"),
            ],
        ),
        (
            RfqCreate(item_name="Aluminium Bracket", material="6061-T6, 3 mm, anodised",
                      quantity=1200, expected_date=in_days(45)),
            [
                q("Precision Metals", "38.00", "INR", 20, "50% advance"),
                q("Kiran Industries", "37.50", "INR", 25, "Net 45"),
                q("Global Parts Ltd", "0.42", "USD", 30, "Net 30"),
                q("UK Brackets", "0.33", "GBP", 40, "Net 60", "Price excludes import duty"),
            ],
        ),
        (
            # No quotes yet: use this one to try the CSV import
            RfqCreate(item_name="Rubber Gasket", material="EPDM, 50 mm OD, 3 mm thick",
                      quantity=10000, expected_date=in_days(60),
                      notes="Try importing sample_data/sample_quotes.csv here"),
            [],
        ),
    ]


def seed_demo() -> None:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    seed_currencies()
    with SessionLocal() as db:
        for rfq_data, quotes in demo_data():
            rfq = db.get(models.Rfq, create_rfq(rfq_data, db).id)
            for quote in quotes:
                add_quote(db, rfq, quote)
            db.commit()
    print("Database reset. Loaded 3 demo RFQs.")


if __name__ == "__main__":
    seed_demo()
