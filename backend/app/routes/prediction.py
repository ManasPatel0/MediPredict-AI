from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database.database import get_db
from app.models.prediction import Prediction
from app.models.user import User
from app.schemas.prediction import PredictionCreate, PredictionResponse
from ml.ai_engine import AIServiceError
from ml.services import get_ai_prediction

router = APIRouter(tags=["Predictions & History"])


@router.post("/predict", status_code=status.HTTP_201_CREATED)
def predict(
    data: PredictionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    patient_data = {
        "age": data.age,
        "gender": data.gender,
        "bmi": data.bmi,
        "glucose": data.glucose,
        "blood_pressure": data.blood_pressure,
    }

    try:
        ai_result = get_ai_prediction(patient_data, language=data.language)
    except AIServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    now = datetime.now(timezone.utc)
    prediction = Prediction(
        age=data.age,
        gender=data.gender,
        bmi=data.bmi,
        glucose=data.glucose,
        blood_pressure=data.blood_pressure,
        predicted_disease=ai_result["predicted_disease"],
        confidence=ai_result["confidence"],
        reason=ai_result["reason"],
        recommendation=ai_result["recommendation"],
        disclaimer=ai_result["disclaimer"],
        risk_level=ai_result["risk_level"],
        recommended_specialty=ai_result["recommended_specialty"],
        model_used=ai_result["model_used"],
        created_at=now,
        user_id=current_user.id,
    )

    db.add(prediction)
    db.commit()
    db.refresh(prediction)

    return {
        "message": "Prediction saved successfully",
        "prediction_id": prediction.id,
        "user": current_user.email,
        "predicted_disease": prediction.predicted_disease,
        "confidence": prediction.confidence,
        "confidence_supported": ai_result["confidence_supported"],
        "risk_level": prediction.risk_level,
        "reason": prediction.reason,
        "recommendation": prediction.recommendation,
        "recommended_specialty": prediction.recommended_specialty,
        "disclaimer": prediction.disclaimer,
        "model_used": prediction.model_used,
        "created_at": prediction.created_at,
    }


@router.get("/history", response_model=List[PredictionResponse])
def prediction_history(
    limit: Optional[int] = Query(default=None, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = (
        db.query(Prediction)
        .filter(Prediction.user_id == current_user.id)
        .order_by(Prediction.id.desc())
        .offset(offset)
    )
    if limit is not None:
        query = query.limit(limit)

    return query.all()


@router.get("/history/{prediction_id}", response_model=PredictionResponse)
def get_prediction_detail(
    prediction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    prediction = (
        db.query(Prediction)
        .filter(
            Prediction.id == prediction_id,
            Prediction.user_id == current_user.id,
        )
        .first()
    )
    if prediction is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Prediction record not found",
        )
    return prediction


@router.delete("/history/{prediction_id}")
def delete_prediction(
    prediction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    prediction = (
        db.query(Prediction)
        .filter(
            Prediction.id == prediction_id,
            Prediction.user_id == current_user.id,
        )
        .first()
    )
    if prediction is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Prediction record not found",
        )

    db.delete(prediction)
    db.commit()
    return {"message": "Prediction deleted successfully", "id": prediction_id}
