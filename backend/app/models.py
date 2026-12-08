from datetime import date, datetime

from sqlalchemy import ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class Supplier(Base):
    __tablename__ = "suppliers"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200, collation="NOCASE"), unique=True)
    address: Mapped[str | None] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    quotes: Mapped[list["Quote"]] = relationship(back_populates="supplier")

class Item(Base):
    __tablename__ = "items"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    material: Mapped[str] = mapped_column(String(200))
    rfqs: Mapped[list["Rfq"]] = relationship(back_populates="item")

class Rfq(Base):
    __tablename__ = "rfqs"
    id: Mapped[int] = mapped_column(primary_key=True)
    item_id: Mapped[int] = mapped_column(ForeignKey("items.id"))
    quantity: Mapped[int] = mapped_column()
    unit: Mapped[str] = mapped_column(String(10), default="pcs")
    expected_date: Mapped[date] = mapped_column()
    notes: Mapped[str | None] = mapped_column(String(1000))
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    item: Mapped["Item"] = relationship(back_populates="rfqs")
    quotes: Mapped[list["Quote"]] = relationship(back_populates="rfq", order_by="Quote.id")

class Quote(Base):
    __tablename__ = "quotes"
    id: Mapped[int] = mapped_column(primary_key=True)
    rfq_id: Mapped[int] = mapped_column(ForeignKey("rfqs.id"))
    supplier_id: Mapped[int] = mapped_column(ForeignKey("suppliers.id"))
    unit_price: Mapped[int] = mapped_column()
    currency_code: Mapped[str] = mapped_column(String(3), ForeignKey("currencies.code"))
    lead_time_days: Mapped[int] = mapped_column()
    payment_terms: Mapped[str | None] = mapped_column(String(200))
    remarks: Mapped[str | None] = mapped_column(String(1000))
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    rfq: Mapped["Rfq"] = relationship(back_populates="quotes")
    supplier: Mapped["Supplier"] = relationship(back_populates="quotes")

class Currency(Base):
    __tablename__ = "currencies"
    code: Mapped[str] = mapped_column(String(3), primary_key=True)
    per_usd: Mapped[float] = mapped_column()
    fetched_at: Mapped[datetime] = mapped_column(server_default=func.now())

