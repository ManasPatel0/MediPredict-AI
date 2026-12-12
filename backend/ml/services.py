import json
import re
from typing import Any, Dict, List, Optional

from app.core.config import settings
from ml.ai_engine import AIServiceError, MODEL_NAME, get_ai_client
from ml.prompts import (
    CHATBOT_SYSTEM_PROMPT,
    EMERGENCY_CARE_NOTICE,
    MEDICAL_DISCLAIMER,
    MEDICAL_SYSTEM_PROMPT,
)

_EMERGENCY_KEYWORDS = (
    "chest pain",
    "shortness of breath",
    "trouble breathing",
    "difficulty breathing",
    "heart attack",
    "stroke",
    "unconscious",
    "fainting",
    "severe bleeding",
    "suicidal",
    "kill myself",
)


def _extract_json_object(raw_text: str) -> Dict[str, Any]:
    text = raw_text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text).strip()

    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    match = re.search(r"\{[\s\S]*\}", text)
    if match:
        try:
            parsed = json.loads(match.group(0))
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass

    raise AIServiceError("AI model returned an unreadable response format.")


def get_ai_prediction(patient_data: dict) -> Dict[str, Any]:
    """Call the configured Groq LLM endpoint to analyze health parameters."""
    client = get_ai_client()

    prompt = (
        f"{MEDICAL_SYSTEM_PROMPT}\n\n"
        f"Patient Data:\n{json.dumps(patient_data, indent=2)}\n\n"
        "Return ONLY valid JSON."
    )

    try:
        response = client.chat.completions.create(
            model=MODEL_NAME,
            messages=[
                {
                    "role": "system",
                    "content": "You are a careful, evidence-aligned healthcare screening assistant.",
                },
                {
                    "role": "user",
                    "content": prompt,
                },
            ],
            temperature=0.2,
        )
    except Exception as exc:
        raise AIServiceError(
            "Unable to reach the AI screening service right now. Please try again shortly."
        ) from exc

    choices = getattr(response, "choices", None)
    if not choices or not choices[0].message or not choices[0].message.content:
        raise AIServiceError("AI screening service returned an empty response.")

    parsed = _extract_json_object(choices[0].message.content)

    predicted_disease = str(parsed.get("predicted_disease") or "").strip()
    if not predicted_disease:
        raise AIServiceError("AI screening service returned an incomplete assessment.")

    risk_level = str(parsed.get("risk_level") or "Moderate").strip().capitalize()
    if risk_level not in ("Low", "Moderate", "Elevated"):
        risk_level = "Moderate"

    reason = str(parsed.get("reason") or "").strip()
    recommendation = str(parsed.get("recommendation") or "").strip()
    recommended_specialty = str(
        parsed.get("recommended_specialty") or "General Practice"
    ).strip()

    if not reason:
        reason = "The screening evaluated your submitted age, BMI, blood glucose, and blood pressure values."
    if not recommendation:
        recommendation = (
            "Please share these health indicators with a licensed physician for personalized medical advice."
        )

    return {
        "predicted_disease": predicted_disease,
        "confidence": None,
        "confidence_supported": False,
        "risk_level": risk_level,
        "reason": reason,
        "recommendation": recommendation,
        "recommended_specialty": recommended_specialty,
        "disclaimer": MEDICAL_DISCLAIMER,
        "model_used": settings.GROQ_MODEL_NAME,
    }


def _has_emergency_keywords(text: str) -> bool:
    lower = text.lower()
    return any(term in lower for term in _EMERGENCY_KEYWORDS)


def get_ai_chat_reply(
    user_message: str,
    conversation_history: Optional[List[Dict[str, str]]] = None,
    patient_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Generate a medically responsible conversational AI response."""
    client = get_ai_client()
    emergency_flagged = _has_emergency_keywords(user_message)

    messages: List[Dict[str, str]] = [
        {"role": "system", "content": CHATBOT_SYSTEM_PROMPT},
    ]

    if patient_context:
        messages.append(
            {
                "role": "system",
                "content": (
                    "User's optional saved screening context (reference accurately only when relevant; "
                    "still remind them this is not a diagnosis):\n"
                    f"{json.dumps(patient_context, indent=2)}"
                ),
            }
        )

    if conversation_history:
        for item in conversation_history[-8:]:
            role = item.get("role")
            content = item.get("content", "")
            if role in ("user", "assistant") and content:
                messages.append({"role": role, "content": content})

    messages.append({"role": "user", "content": user_message})

    try:
        response = client.chat.completions.create(
            model=MODEL_NAME,
            messages=messages,
            temperature=0.3,
        )
    except Exception as exc:
        raise AIServiceError(
            "Unable to reach the AI Healthcare Assistant right now. Please try again shortly."
        ) from exc

    choices = getattr(response, "choices", None)
    if not choices or not choices[0].message or not choices[0].message.content:
        raise AIServiceError("AI Healthcare Assistant returned an empty response.")

    raw_content = choices[0].message.content.strip()
    reply = ""
    suggested_questions: List[str] = []

    try:
        parsed = _extract_json_object(raw_content)
        reply = str(parsed.get("reply") or "").strip()
        raw_suggestions = parsed.get("suggested_questions")
        if isinstance(raw_suggestions, list):
            suggested_questions = [
                str(q).strip() for q in raw_suggestions if str(q).strip()
            ][:3]
    except AIServiceError:
        # If the model answered directly in prose instead of JSON, surface the genuine text safely.
        reply = raw_content

    if not reply:
        raise AIServiceError("AI Healthcare Assistant returned an empty reply.")

    if not suggested_questions:
        suggested_questions = [
            "What questions should I ask my doctor at my next checkup?",
            "How do blood glucose and blood pressure relate to overall risk?",
            "What healthy daily habits help support cardiometabolic wellness?",
        ]

    return {
        "reply": reply,
        "disclaimer": MEDICAL_DISCLAIMER,
        "emergency_notice": EMERGENCY_CARE_NOTICE,
        "emergency_flagged": emergency_flagged,
        "suggested_questions": suggested_questions,
        "context_used": bool(patient_context),
        "model_used": settings.GROQ_MODEL_NAME,
    }
