import json
import re
from typing import Any, Dict, List, Optional

from app.core.config import settings
from ml.ai_engine import AIServiceError, MODEL_NAME, get_ai_client
from ml.prompts import (
    CHATBOT_SYSTEM_PROMPT,
    EMERGENCY_CARE_NOTICE,
    HOME_REMEDY_SYSTEM_PROMPT,
    MEDICAL_DISCLAIMER,
    MEDICAL_SYSTEM_PROMPT,
)

_EMERGENCY_KEYWORDS = (
    "chest pain",
    "shortness of breath",
    "trouble breathing",
    "difficulty breathing",
    "saans lene",
    "heart attack",
    "stroke",
    "unconscious",
    "behosh",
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


_LANGUAGE_DIRECTIVES = {
    "en": "Respond strictly in clear, natural English.",
    "hi": "Respond strictly in simple, natural Hindi using Devanagari script (हिंदी).",
    "hinglish": "Respond in clear, friendly Hinglish (natural conversational Hindi written in Roman English letters).",
}

_LOCALIZED_DISCLAIMERS = {
    "en": MEDICAL_DISCLAIMER,
    "hi": "यह AI स्वास्थ्य स्क्रीनिंग केवल जानकारी और शिक्षा के उद्देश्य से है। यह कोई पक्का मेडिकल निदान नहीं है और न ही डॉक्टर की सलाह का विकल्प है।",
    "hinglish": "Ye AI health screening sirf jaankari aur guidance ke liye hai. Ye confirmed medical diagnosis nahi hai aur doctor ke ilaaj ka substitute nahi hai.",
}

_LOCALIZED_EMERGENCY = {
    "en": EMERGENCY_CARE_NOTICE,
    "hi": "यदि आपको सीने में दर्द, सांस लेने में कठिनाई, अचानक कमजोरी, या गंभीर रक्तस्राव हो रहा है, तो तुरंत आपातकालीन चिकित्सा सहायता लें या नजदीकी अस्पताल जाएं।",
    "hinglish": "Agar aapko chest pain, saans lene me dikkat, behoshi, ya severe bleeding ho rahi hai, to turant emergency medical help lein ya nazdeeki hospital jayein.",
}


def _language_instruction(language: str) -> str:
    return _LANGUAGE_DIRECTIVES.get(language, _LANGUAGE_DIRECTIVES["en"])


def get_ai_prediction(patient_data: dict, language: str = "en") -> Dict[str, Any]:
    """Call the configured Groq LLM endpoint to analyze health parameters."""
    client = get_ai_client()
    lang_note = _language_instruction(language)

    prompt = (
        f"{MEDICAL_SYSTEM_PROMPT}\n\n"
        f"Language Requirement: {lang_note} "
        "(Keep JSON keys exact and keep 'risk_level' strictly one of 'Low', 'Moderate', 'Elevated'.)\n\n"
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
        "disclaimer": _LOCALIZED_DISCLAIMERS.get(language, MEDICAL_DISCLAIMER),
        "model_used": settings.GROQ_MODEL_NAME,
    }


def _has_emergency_keywords(text: str) -> bool:
    lower = text.lower()
    return any(term in lower for term in _EMERGENCY_KEYWORDS)


def get_ai_chat_reply(
    user_message: str,
    conversation_history: Optional[List[Dict[str, str]]] = None,
    patient_context: Optional[Dict[str, Any]] = None,
    language: str = "en",
) -> Dict[str, Any]:
    """Generate a medically responsible conversational triage response."""
    client = get_ai_client()
    emergency_flagged = _has_emergency_keywords(user_message)
    lang_note = _language_instruction(language)

    messages: List[Dict[str, str]] = [
        {
            "role": "system",
            "content": (
                f"{CHATBOT_SYSTEM_PROMPT}\n\n"
                f"Active Language Preference: {lang_note} "
                "(Write 'reply', 'likely_issue', and 'suggested_questions' in this language, "
                "while keeping JSON keys and 'severity' values strictly in English.)"
            ),
        },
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
    likely_issue = ""
    severity = "general"
    ask_permission = False
    recommended_specialty = "General Practice"
    suggested_questions: List[str] = []

    try:
        parsed = _extract_json_object(raw_content)
        reply = str(parsed.get("reply") or "").strip()
        likely_issue = str(parsed.get("likely_issue") or "").strip()
        raw_sev = str(parsed.get("severity") or "general").strip().lower()
        if raw_sev in ("general", "non_critical", "critical"):
            severity = raw_sev
        ask_permission = bool(parsed.get("ask_permission", False))
        recommended_specialty = str(
            parsed.get("recommended_specialty") or "General Practice"
        ).strip()
        raw_suggestions = parsed.get("suggested_questions")
        if isinstance(raw_suggestions, list):
            suggested_questions = [
                str(q).strip() for q in raw_suggestions if str(q).strip()
            ][:3]
    except AIServiceError:
        reply = raw_content

    if emergency_flagged or severity == "critical":
        severity = "critical"
        ask_permission = False
        emergency_flagged = True
        if recommended_specialty == "General Practice":
            recommended_specialty = "Emergency"

    if not reply:
        raise AIServiceError("AI Healthcare Assistant returned an empty reply.")

    if not suggested_questions:
        suggested_questions = [
            "What questions should I ask my doctor at my next checkup?",
            "How long should I monitor these symptoms?",
        ]

    return {
        "reply": reply,
        "likely_issue": likely_issue or None,
        "severity": severity,
        "ask_permission": ask_permission,
        "recommended_specialty": recommended_specialty,
        "disclaimer": _LOCALIZED_DISCLAIMERS.get(language, MEDICAL_DISCLAIMER),
        "emergency_notice": _LOCALIZED_EMERGENCY.get(language, EMERGENCY_CARE_NOTICE),
        "emergency_flagged": emergency_flagged,
        "suggested_questions": suggested_questions,
        "context_used": bool(patient_context),
        "model_used": settings.GROQ_MODEL_NAME,
    }


def get_ai_home_remedies(
    issue_summary: str,
    patient_context: Optional[Dict[str, Any]] = None,
    language: str = "en",
) -> Dict[str, Any]:
    """Generate structured non-pharmacological home remedies for non-critical symptoms."""
    if _has_emergency_keywords(issue_summary):
        raise ValueError(
            "Home remedies cannot be recommended for urgent or critical symptoms. Please seek immediate medical care."
        )

    client = get_ai_client()
    lang_note = _language_instruction(language)
    user_prompt = (
        f"Language Requirement: {lang_note}\n"
        f"Symptom / Issue to support safely at home:\n{issue_summary}"
    )
    if patient_context:
        user_prompt += f"\n\nUser screening metrics:\n{json.dumps(patient_context, indent=2)}"

    try:
        response = client.chat.completions.create(
            model=MODEL_NAME,
            messages=[
                {"role": "system", "content": HOME_REMEDY_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.25,
        )
    except Exception as exc:
        raise AIServiceError(
            "Unable to load personalized home remedy guidance right now. Please try again."
        ) from exc

    choices = getattr(response, "choices", None)
    if not choices or not choices[0].message or not choices[0].message.content:
        raise AIServiceError("AI wellness guide returned an empty response.")

    parsed = _extract_json_object(choices[0].message.content)
    condition_summary = str(parsed.get("condition_summary") or issue_summary).strip()

    raw_remedies = parsed.get("remedies") or []
    remedies = []
    if isinstance(raw_remedies, list):
        for item in raw_remedies[:5]:
            if isinstance(item, dict) and str(item.get("title") or "").strip():
                remedies.append(
                    {
                        "title": str(item.get("title")).strip(),
                        "instructions": str(item.get("instructions") or "").strip(),
                        "why_it_helps": str(item.get("why_it_helps") or "").strip(),
                    }
                )

    if not remedies:
        raise AIServiceError("AI wellness guide returned incomplete remedy details.")

    precautions = [
        str(p).strip()
        for p in (parsed.get("precautions") or [])
        if str(p).strip()
    ][:4]
    when_to_see_doctor = [
        str(w).strip()
        for w in (parsed.get("when_to_see_doctor") or [])
        if str(w).strip()
    ][:4]

    if not when_to_see_doctor:
        when_to_see_doctor = [
            "Symptoms worsen or do not improve after 2–3 days.",
            "High fever, severe pain, dizziness, or breathing difficulty develops.",
        ]

    return {
        "condition_summary": condition_summary,
        "remedies": remedies,
        "precautions": precautions,
        "when_to_see_doctor": when_to_see_doctor,
        "disclaimer": _LOCALIZED_DISCLAIMERS.get(language, MEDICAL_DISCLAIMER),
        "model_used": settings.GROQ_MODEL_NAME,
    }
