from decimal import ROUND_HALF_UP, Decimal

# Approximate rates
SEED_RATES: dict[str, float] = {
    "USD": 1.0,
    "INR": 92.64,
    "EUR": 0.92,
    "GBP": 0.77,
    "CNY": 6.67,
}
SUPPORTED_CURRENCIES = set(SEED_RATES)

CENT = Decimal("0.01")


def to_minor(amount: Decimal) -> int:
    """4.75 -> 475"""
    return int((amount * 100).to_integral_value(rounding=ROUND_HALF_UP))


def from_minor(minor: int) -> Decimal:
    """475 -> Decimal('4.75')"""
    return (Decimal(minor) / 100).quantize(CENT)


def convert_minor(minor: int, from_per_usd: float, to_per_usd: float) -> int:
    """Convert an amount between currencies, rounding once at the end."""
    value = Decimal(minor) * Decimal(str(to_per_usd)) / Decimal(str(from_per_usd))
    return int(value.to_integral_value(rounding=ROUND_HALF_UP))