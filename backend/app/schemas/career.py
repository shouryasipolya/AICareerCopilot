import datetime
from typing import List, Optional
from pydantic import BaseModel, Field

class CareerAnalyzeRequest(BaseModel):
    education: Optional[str] = ""
    skills: Optional[List[str]] = []
    interests: Optional[List[str]] = []
    career_goals: Optional[List[str]] = []
    target_role: Optional[str] = ""
    resume_text: Optional[str] = ""

class CareerPathItem(BaseModel):
    role_title: str
    match_percentage: int
    salary_range: str
    job_market_growth: str
    why_fit: List[str]
    missing_skills: List[str]
    suitable_alternatives: List[str]
    key_responsibilities: List[str]

class CareerRecommendationOut(BaseModel):
    top_recommendations: List[CareerPathItem]
    overall_skill_gap_summary: str
    actionable_next_steps: List[str]
    is_demo_mode: bool = False
    ai_status_message: str = ""
