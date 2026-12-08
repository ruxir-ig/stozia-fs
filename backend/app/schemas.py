from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints, field_validator

from .currency import SUPPORTED_CURRENCIES

ALLOWED_UNITS = {"pcs"}

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]
LongText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)]


def blank_to_none(v):
    if isinstance(v, str) and not v.strip():
        return None
    return v


class RfqCreate(BaseModel):
    item_name: Name
    material: Name
    quantity: int = Field(ge=1, le=10_000_000)
    unit: str = "pcs"
    expected_date: date
    notes: LongText | None = None

    _blank_notes = field_validator("notes", mode="before")(blank_to_none)

    @field_validator("unit")
    @classmethod
    def unit_allowed(cls, v: str) -> str:
        if v not in ALLOWED_UNITS:
            raise ValueError(f"unit must be one of: {', '.join(sorted(ALLOWED_UNITS))}")
        return v

    @field_validator("expected_date")
    @classmethod
    def not_in_past(cls, v: date) -> date:
        if v < date.today():
            raise ValueError("expected date cannot be in the past")
        return v


class QuoteCreate(BaseModel):
    supplier_name: Name
    unit_price: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    currency_code: Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True)]
    lead_time_days: int = Field(ge=0, le=3650)
    payment_terms: ShortText | None = None
    remarks: LongText | None = None

    _blank_text = field_validator("payment_terms", "remarks", mode="before")(blank_to_none)

    @field_validator("currency_code")
    @classmethod
    def currency_supported(cls, v: str) -> str:
        if v not in SUPPORTED_CURRENCIES:
            raise ValueError(f"currency must be one of: {', '.join(sorted(SUPPORTED_CURRENCIES))}")
        return v


class RfqOut(BaseModel):
    id: int
    item_name: str
    material: str
    quantity: int
    unit: str
    expected_date: date
    notes: str | None
    created_at: datetime
    quote_count: int


class QuoteRow(BaseModel):
    id: int
    supplier_name: str
    unit_price: Decimal
    currency_code: str
    total_price: Decimal       # in the quote's own currency
    total_in_display: Decimal  # converted to the display currency
    lead_time_days: int
    payment_terms: str | None
    remarks: str | None
    created_at: datetime
    is_best: bool


class Comparison(BaseModel):
    rfq: RfqOut
    display_currency: str
    rates_as_of: datetime | None
    quotes: list[QuoteRow]
    best_quote_ids: list[int]