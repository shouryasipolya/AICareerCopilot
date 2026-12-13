import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict


class ResumeAnalysisResult(BaseModel):
    id: Optional[int] = None
    filename: Optional[str] = None
    career_fit_score: int
    ats_score: int
    extracted_skills: List[str]
    strengths: List[str]
    weaknesses: List[str]
    suggestions: List[str]
    experience_summary: str
    projects_summary: str
    recommended_roles: List[str]
    is_demo_mode: bool = False
    ai_status_message: str = ""


class ResumeOut(BaseModel):
    id: int
    user_id: int
    filename: str
    career_fit_score: int
    ats_score: int
    skills: List[str]
    strengths: List[str]
    weaknesses: List[str]
    suggestions: List[str]
    experience_summary: str
    projects_summary: str
    recommended_roles: List[str] = []
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)
