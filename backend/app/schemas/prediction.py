from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class PredictionCreate(BaseModel):
    age: int = Field(..., ge=1, le=120, description="Patient age in years (1-120)")
    gender: Literal["Male", "Female", "Other"]
    bmi: float = Field(..., ge=10.0, le=80.0, description="Body Mass Index (10-80)")
    glucose: float = Field(
        ..., ge=20.0, le=600.0, description="Blood glucose in mg/dL (20-600)"
    )
    blood_pressure: float = Field(
        ..., ge=40.0, le=260.0, description="Systolic blood pressure in mmHg (40-260)"
    )
    language: Literal["en", "hi", "hinglish"] = "en"

    @field_validator("gender", mode="before")
    @classmethod
    def normalize_gender(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("Gender must be Male, Female, or Other.")
        normalized = value.strip().capitalize()
        if normalized not in ("Male", "Female", "Other"):
            raise ValueError("Gender must be Male, Female, or Other.")
        return normalized


class PredictionResponse(BaseModel):
    id: int
    age: int
    gender: str
    bmi: float
    glucose: float
    blood_pressure: float
    predicted_disease: str
    confidence: Optional[float] = None
    reason: Optional[str] = None
    recommendation: Optional[str] = None
    disclaimer: Optional[str] = None
    risk_level: Optional[str] = None
    recommended_specialty: Optional[str] = None
    model_used: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
