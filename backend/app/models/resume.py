import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from backend.app.database import Base

class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(512), nullable=False)
    extracted_text = Column(Text, default="")
    career_fit_score = Column(Integer, default=0)
    ats_score = Column(Integer, default=0)
    skills = Column(Text, default="[]")  # JSON
    strengths = Column(Text, default="[]")  # JSON
    weaknesses = Column(Text, default="[]")  # JSON
    suggestions = Column(Text, default="[]")  # JSON
    experience_summary = Column(Text, default="")
    projects_summary = Column(Text, default="")
    full_analysis = Column(Text, default="{}")  # JSON
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="resumes")
