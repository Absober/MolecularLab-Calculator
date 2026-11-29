from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from ..auth import (
    create_access_token, get_current_user, hash_password, require_role, verify_password,
)
from ..database import get_db
from ..models import User
from ..schemas import LoginRequest, TokenResponse, UserCreate

router = APIRouter(prefix="/api", tags=["Authentication & Users"])


def _authenticate(db: Session, email: str, password: str) -> TokenResponse:
    user = db.query(User).filter(User.email == email.strip().lower()).first()
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account disabled")
    return TokenResponse(
        access_token=create_access_token(user.email, user.role),
        role=user.role,
        full_name=user.full_name,
    )


@router.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    return _authenticate(db, payload.email, payload.password)


@router.post("/auth/register", response_model=TokenResponse)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    """Public self-registration: new accounts are researcher role and active immediately."""
    email = payload.email.strip().lower()
    full_name = payload.full_name.strip()
    if not email or not full_name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Full name and email are required")
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")
    user = User(
        email=email, full_name=full_name,
        hashed_password=hash_password(payload.password),
        role="researcher", is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenResponse(
        access_token=create_access_token(user.email, user.role),
        role=user.role, full_name=user.full_name,
    )


@router.post("/auth/token", response_model=TokenResponse, include_in_schema=False)
def oauth2_token(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """OAuth2-compatible token endpoint for Swagger UI and tooling."""
    return _authenticate(db, form.username, form.password)


@router.get("/auth/me")
def me(user: User = Depends(get_current_user)):
    return {
        "id": user.id, "email": user.email, "full_name": user.full_name,
        "role": user.role, "org_id": user.org_id,
    }


@router.get("/users")
def list_users(db: Session = Depends(get_db), _: User = Depends(require_role("admin"))):
    return [
        {"id": u.id, "email": u.email, "full_name": u.full_name, "role": u.role,
         "is_active": u.is_active, "org_id": u.org_id}
        for u in db.query(User).all()
    ]


@router.post("/users", status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate, db: Session = Depends(get_db), _: User = Depends(require_role("admin"))):
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        email=payload.email.lower(), full_name=payload.full_name,
        hashed_password=hash_password(payload.password), role=payload.role,
        org_id=payload.org_id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"id": user.id, "email": user.email, "role": user.role}
