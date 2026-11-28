from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user, require_role
from ..database import get_db
from ..dates import as_date
from ..models import ExchangeRate, User

router = APIRouter(prefix="/api/currency", tags=["Currency & Exchange Rates"])


def _rate_dict(r: ExchangeRate) -> dict:
    return {
        "id": r.id, "from_code": r.from_code, "to_code": r.to_code, "rate": r.rate,
        "effective_date": str(r.effective_date), "source": r.source, "verified": r.verified,
        "note": r.note, "created_at": str(r.created_at),
    }


@router.get("/rates")
def list_rates(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return [_rate_dict(r) for r in db.query(ExchangeRate).order_by(ExchangeRate.effective_date.desc()).all()]


@router.get("/rates/current")
def current_rate(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    rate = db.query(ExchangeRate).order_by(ExchangeRate.effective_date.desc(), ExchangeRate.id.desc()).first()
    if not rate:
        raise HTTPException(status_code=404, detail="No exchange rate recorded")
    return _rate_dict(rate)


@router.post("/rates", status_code=201)
def add_rate(payload: dict, db: Session = Depends(get_db), _: User = Depends(require_role("admin", "lab_manager"))):
    rate = ExchangeRate(
        from_code=(payload.get("from_code") or "USD").upper(),
        to_code=(payload.get("to_code") or "TZS").upper(),
        rate=float(payload["rate"]),
        effective_date=as_date(payload.get("effective_date")) or date.today(),
        source=payload.get("source") or "manually_entered",
        verified=bool(payload.get("verified", False)),
        note=payload.get("note"),
    )
    if rate.rate <= 0:
        raise HTTPException(status_code=422, detail="Rate must be positive")
    db.add(rate)
    db.commit()
    db.refresh(rate)
    return _rate_dict(rate)


@router.post("/convert")
def convert(payload: dict, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    amount = float(payload["amount"])
    from_code = (payload.get("from_code") or "USD").upper()
    to_code = (payload.get("to_code") or "TZS").upper()
    rate_value = payload.get("rate")
    rate_record = None
    if rate_value is None:
        rate_record = db.query(ExchangeRate).filter(
            ExchangeRate.from_code == from_code, ExchangeRate.to_code == to_code
        ).order_by(ExchangeRate.effective_date.desc()).first()
        if not rate_record:
            raise HTTPException(status_code=404, detail="No recorded rate for this currency pair")
        rate_value = rate_record.rate

    if from_code == to_code:
        converted = amount
    elif from_code == "USD" and to_code == "TZS":
        converted = amount * rate_value
    elif from_code == "TZS" and to_code == "USD":
        converted = amount / rate_value
    else:
        raise HTTPException(status_code=422, detail="Only USD and TZS are supported")

    return {
        "amount": amount, "from_code": from_code, "to_code": to_code,
        "converted_amount": round(converted, 2), "rate": rate_value,
        "rate_source": rate_record.source if rate_record else "caller_supplied",
        "rate_verified": rate_record.verified if rate_record else False,
        "rate_date": str(rate_record.effective_date) if rate_record else None,
    }
