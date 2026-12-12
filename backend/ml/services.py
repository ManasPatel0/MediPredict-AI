import json
import re
from typing import Any, Dict

from app.core.config import settings
from ml.ai_engine import AIServiceError, MODEL_NAME, get_ai_client
from ml.prompts import MEDICAL_DISCLAIMER, MEDICAL_SYSTEM_PROMPT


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

    # Generative LLMs do not compute true statistical calibration probabilities,
    # so confidence is intentionally omitted (None) rather than fabricated.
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
