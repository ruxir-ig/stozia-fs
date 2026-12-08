from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select

from . import models
from .currency import SEED_RATES
from .database import Base, SessionLocal, engine
from .routes import router

Base.metadata.create_all(bind=engine)


def seed_currencies() -> None:
    with SessionLocal() as db:
        existing = set(db.scalars(select(models.Currency.code)))
        for code, rate in SEED_RATES.items():
            if code not in existing:
                db.add(models.Currency(code=code, per_usd=rate))
        db.commit()


seed_currencies()

app = FastAPI(title="Stozia RFQ Quote Comparison")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router)


@app.get("/health")
def health():
    return {"status": "ok"}