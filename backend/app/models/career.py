import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from backend.app.database import Base

class CareerRecommendation(Base):
    __tablename__ = "career_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role_title = Column(String(255), nullable=False)
    match_percentage = Column(Integer, default=70)
    reasons = Column(Text, default="[]")  # JSON
    missing_skills = Column(Text, default="[]")  # JSON
    suitable_alternatives = Column(Text, default="[]")  # JSON
    salary_range = Column(String(100), default="$70k - $120k")
    job_market_growth = Column(String(100), default="High (+15% projected)")
    key_responsibilities = Column(Text, default="[]")  # JSON
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="career_recommendations")
