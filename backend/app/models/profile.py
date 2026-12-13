import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from backend.app.database import Base

class Profile(Base):
    __tablename__ = "profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    education = Column(String(255), default="")
    current_role = Column(String(255), default="")
    experience_years = Column(Float, default=0.0)
    skills = Column(Text, default="[]")  # JSON encoded list of strings
    interests = Column(Text, default="[]")  # JSON encoded list of strings
    career_goals = Column(Text, default="[]")  # JSON encoded list of strings
    target_industry = Column(String(255), default="")
    preferred_locations = Column(String(255), default="")
    bio = Column(Text, default="")
    readiness_score = Column(Integer, default=65)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    user = relationship("User", back_populates="profile")
