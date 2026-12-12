from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.database.database import get_db
from app.models.chat_message import ChatMessage
from app.models.prediction import Prediction
from app.models.user import User
from app.schemas.chat import (
    ChatMessageResponse,
    ChatReplyResponse,
    ChatRequest,
    RemedyRequest,
    RemedyResponse,
)
from ml.ai_engine import AIServiceError
from ml.services import get_ai_chat_reply, get_ai_home_remedies

router = APIRouter(tags=["AI Healthcare Chatbot"])


@router.post("/chat", response_model=ChatReplyResponse)
def send_chat_message(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    patient_context = None
    linked_prediction_id = None

    if payload.prediction_id is not None:
        prediction = (
            db.query(Prediction)
            .filter(
                Prediction.id == payload.prediction_id,
                Prediction.user_id == current_user.id,
            )
            .first()
        )
        if prediction is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Referenced prediction record not found.",
            )
        linked_prediction_id = prediction.id
        patient_context = {
            "age": prediction.age,
            "gender": prediction.gender,
            "bmi": prediction.bmi,
            "glucose_mg_dl": prediction.glucose,
            "systolic_bp_mmhg": prediction.blood_pressure,
            "screening_indicator": prediction.predicted_disease,
            "risk_level": prediction.risk_level,
            "recommended_specialty": prediction.recommended_specialty,
        }
    elif payload.include_latest_context:
        latest = (
            db.query(Prediction)
            .filter(Prediction.user_id == current_user.id)
            .order_by(Prediction.id.desc())
            .first()
        )
        if latest is not None:
            linked_prediction_id = latest.id
            patient_context = {
                "age": latest.age,
                "gender": latest.gender,
                "bmi": latest.bmi,
                "glucose_mg_dl": latest.glucose,
                "systolic_bp_mmhg": latest.blood_pressure,
                "screening_indicator": latest.predicted_disease,
                "risk_level": latest.risk_level,
                "recommended_specialty": latest.recommended_specialty,
            }

    recent_rows = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.id.desc())
        .limit(8)
        .all()
    )
    history = [
        {"role": row.role, "content": row.content}
        for row in reversed(recent_rows)
    ]

    try:
        ai_result = get_ai_chat_reply(
            user_message=payload.message,
            conversation_history=history,
            patient_context=patient_context,
            language=payload.language,
        )
    except AIServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    now = datetime.now(timezone.utc)
    user_msg = ChatMessage(
        user_id=current_user.id,
        prediction_id=linked_prediction_id,
        role="user",
        content=payload.message,
        created_at=now,
    )
    assistant_msg = ChatMessage(
        user_id=current_user.id,
        prediction_id=linked_prediction_id,
        role="assistant",
        content=ai_result["reply"],
        model_used=ai_result["model_used"],
        created_at=now,
    )

    db.add(user_msg)
    db.add(assistant_msg)
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    return ChatReplyResponse(
        reply=ai_result["reply"],
        likely_issue=ai_result.get("likely_issue"),
        severity=ai_result.get("severity", "general"),
        ask_permission=ai_result.get("ask_permission", False),
        recommended_specialty=ai_result.get("recommended_specialty"),
        disclaimer=ai_result["disclaimer"],
        emergency_notice=ai_result["emergency_notice"],
        emergency_flagged=ai_result["emergency_flagged"],
        suggested_questions=ai_result["suggested_questions"],
        context_used=ai_result["context_used"],
        model_used=ai_result["model_used"],
        user_message_id=user_msg.id,
        assistant_message_id=assistant_msg.id,
        created_at=assistant_msg.created_at,
    )


@router.post("/chat/remedies", response_model=RemedyResponse)
def generate_home_remedies(
    payload: RemedyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    patient_context = None
    if payload.include_latest_context:
        latest = (
            db.query(Prediction)
            .filter(Prediction.user_id == current_user.id)
            .order_by(Prediction.id.desc())
            .first()
        )
        if latest is not None:
            patient_context = {
                "age": latest.age,
                "gender": latest.gender,
                "bmi": latest.bmi,
                "glucose_mg_dl": latest.glucose,
                "systolic_bp_mmhg": latest.blood_pressure,
            }

    try:
        return get_ai_home_remedies(
            issue_summary=payload.issue_summary,
            patient_context=patient_context,
            language=payload.language,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except AIServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc


@router.get("/chat/history", response_model=List[ChatMessageResponse])
def get_chat_history(
    limit: int = Query(default=40, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.id.desc())
        .limit(limit)
        .all()
    )
    return list(reversed(rows))


@router.delete("/chat/history")
def clear_chat_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    deleted = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .delete()
    )
    db.commit()
    return {"message": "Chat history cleared.", "deleted_count": deleted}
