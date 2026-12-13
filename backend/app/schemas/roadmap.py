import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict


class RoadmapGenerateRequest(BaseModel):
    target_role: str = Field(..., min_length=2, max_length=150)
    duration_weeks: Optional[int] = Field(default=8, ge=2, le=24)
    current_level: Optional[str] = Field(default="Beginner to Intermediate", max_length=100)
    specific_focus_areas: Optional[List[str]] = []


class TaskItem(BaseModel):
    id: str
    title: str
    completed: bool = False
    resource_type: str = "Guide"
    resource_url: Optional[str] = ""


class WeekPlan(BaseModel):
    week_number: int
    theme: str
    objectives: List[str]
    tasks: List[TaskItem]
    mini_project: str


class RoadmapOut(BaseModel):
    id: int
    user_id: int
    target_role: str
    duration_weeks: int
    summary: str
    weeks_data: List[WeekPlan]
    completed_task_ids: List[str]
    progress_percentage: float
    created_at: datetime.datetime
    is_demo_mode: bool = False
    ai_status_message: str = ""

    model_config = ConfigDict(from_attributes=True)


class RoadmapSummaryOut(BaseModel):
    id: int
    target_role: str
    duration_weeks: int
    progress_percentage: float
    created_at: datetime.datetime


class TaskToggleRequest(BaseModel):
    task_id: str
    completed: bool
    roadmap_id: Optional[int] = None
