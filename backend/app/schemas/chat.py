from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    prediction_id: Optional[int] = Field(default=None, ge=1)
    include_latest_context: bool = True
    language: Literal["en", "hi", "hinglish"] = "en"

    @field_validator("message")
    @classmethod
    def validate_non_empty_message(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be blank.")
        return cleaned


class ChatMessageResponse(BaseModel):
    id: int
    role: Literal["user", "assistant"]
    content: str
    prediction_id: Optional[int] = None
    model_used: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatReplyResponse(BaseModel):
    reply: str
    likely_issue: Optional[str] = None
    severity: Literal["general", "non_critical", "critical"] = "general"
    ask_permission: bool = False
    recommended_specialty: Optional[str] = "General Practice"
    disclaimer: str
    emergency_notice: str
    emergency_flagged: bool = False
    suggested_questions: List[str]
    context_used: bool = False
    model_used: str
    user_message_id: int
    assistant_message_id: int
    created_at: datetime


class RemedyRequest(BaseModel):
    issue_summary: str = Field(..., min_length=2, max_length=1000)
    include_latest_context: bool = True
    language: Literal["en", "hi", "hinglish"] = "en"

    @field_validator("issue_summary")
    @classmethod
    def validate_issue(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Please describe the symptom or issue.")
        return cleaned


class RemedyItem(BaseModel):
    title: str
    instructions: str
    why_it_helps: str


class RemedyResponse(BaseModel):
    condition_summary: str
    remedies: List[RemedyItem]
    precautions: List[str]
    when_to_see_doctor: List[str]
    disclaimer: str
    model_used: str
