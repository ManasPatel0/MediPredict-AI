from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.database import Base


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)

    age = Column(Integer, nullable=False)
    gender = Column(String(32), nullable=False)
    bmi = Column(Float, nullable=False)
    glucose = Column(Float, nullable=False)
    blood_pressure = Column(Float, nullable=False)

    predicted_disease = Column(String(255), nullable=False)
    confidence = Column(Float, nullable=True)

    reason = Column(Text, nullable=True)
    recommendation = Column(Text, nullable=True)
    disclaimer = Column(Text, nullable=True)
    risk_level = Column(String(50), nullable=True)
    recommended_specialty = Column(String(120), nullable=True)
    model_used = Column(String(120), nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=True,
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    user = relationship("User", back_populates="predictions")
