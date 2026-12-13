import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    education: Optional[str] = Field(default=None, max_length=255)
    current_role: Optional[str] = Field(default=None, max_length=255)
    experience_years: Optional[float] = Field(default=None, ge=0.0, le=60.0)
    skills: Optional[List[str]] = None
    interests: Optional[List[str]] = None
    career_goals: Optional[List[str]] = None
    target_industry: Optional[str] = Field(default=None, max_length=255)
    preferred_locations: Optional[str] = Field(default=None, max_length=255)
    bio: Optional[str] = Field(default=None, max_length=2000)


class ProfileOut(BaseModel):
    id: int
    user_id: int
    full_name: str = ""
    email: str = ""
    education: str
    current_role: str
    experience_years: float
    skills: List[str]
    interests: List[str]
    career_goals: List[str]
    target_industry: str
    preferred_locations: str
    bio: str
    readiness_score: int
    updated_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)
