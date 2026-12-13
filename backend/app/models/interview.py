import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from backend.app.database import Base

class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role_title = Column(String(255), nullable=False)
    difficulty_level = Column(String(50), default="Mid-Level")
    questions_data = Column(Text, default="[]")  # JSON list of questions
    submissions_data = Column(Text, default="[]")  # JSON list of user answers & AI feedback
    overall_score = Column(Integer, default=0)
    summary_feedback = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="interviews")
