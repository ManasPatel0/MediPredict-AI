from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.auth.jwt_handler import create_access_token
from app.core.config import settings
from app.database.database import get_db
from app.models.prediction import Prediction
from app.models.user import User
from app.schemas.user import (
    UserCreate,
    UserLogin,
    UserResponse,
    UserStatsResponse,
    UserUpdate,
)
from app.utils.security import hash_password, verify_password

router = APIRouter(tags=["Authentication & Users"])


@router.post(
    "/signup",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def signup(user: UserCreate, db: Session = Depends(get_db)):
    normalized_email = user.email.strip().lower()
    existing_user = (
        db.query(User)
        .filter(func.lower(User.email) == normalized_email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    new_user = User(
        full_name=user.full_name,
        email=normalized_email,
        password=hash_password(user.password),
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        ) from exc

    return new_user


def _authenticate_user(email: str, password: str, db: Session) -> User:
    normalized_email = email.strip().lower()
    existing_user = (
        db.query(User)
        .filter(func.lower(User.email) == normalized_email)
        .first()
    )

    if not existing_user or not verify_password(password, existing_user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return existing_user


def _build_login_payload(user: User) -> dict:
    access_token = create_access_token(data={"sub": user.email})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
        },
    }


@router.post("/login")
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = _authenticate_user(form_data.username, form_data.password, db)
    return _build_login_payload(user)


@router.post("/login/json")
def login_json(payload: UserLogin, db: Session = Depends(get_db)):
    user = _authenticate_user(payload.email, payload.password, db)
    return _build_login_payload(user)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/me", response_model=UserResponse)
def update_me(
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    current_user.full_name = payload.full_name
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/me/stats", response_model=UserStatsResponse)
def get_my_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    predictions = (
        db.query(Prediction)
        .filter(Prediction.user_id == current_user.id)
        .order_by(Prediction.id.desc())
        .all()
    )

    total = len(predictions)
    if total == 0:
        return UserStatsResponse(total_predictions=0)

    latest = predictions[0]
    avg_bmi = round(sum(p.bmi for p in predictions) / total, 1)
    avg_glucose = round(sum(p.glucose for p in predictions) / total, 1)
    avg_bp = round(sum(p.blood_pressure for p in predictions) / total, 1)

    return UserStatsResponse(
        total_predictions=total,
        latest_prediction={
            "id": latest.id,
            "predicted_disease": latest.predicted_disease,
            "confidence": latest.confidence,
            "risk_level": latest.risk_level,
            "created_at": latest.created_at,
        },
        average_bmi=avg_bmi,
        average_glucose=avg_glucose,
        average_blood_pressure=avg_bp,
    )
