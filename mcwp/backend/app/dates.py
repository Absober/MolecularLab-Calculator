from datetime import date
from typing import Any, Optional


def as_date(value: Any) -> Optional[date]:
    """Normalise JSON date strings to Python dates before ORM persistence.

    SQLite's Date type rejects strings, and browser date inputs submit ISO
    strings. Keep this conversion in one place so every write endpoint behaves
    consistently across SQLite and PostgreSQL.
    """
    if value is None or isinstance(value, date):
        return value
    try:
        return date.fromisoformat(str(value)[:10])
    except (TypeError, ValueError):
        return None
