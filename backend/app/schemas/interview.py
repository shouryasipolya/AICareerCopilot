import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict


class InterviewStartRequest(BaseModel):
    role_title: str = Field(..., min_length=2, max_length=150)
    difficulty_level: Optional[str] = Field(default="Mid-Level", max_length=50)
    question_count: Optional[int] = Field(default=5, ge=3, le=10)


class InterviewQuestion(BaseModel):
    id: int
    category: str
    question: str
    expected_key_points: List[str]


class AnswerSubmissionRequest(BaseModel):
    session_id: int
    question_id: int
    user_answer: str = Field(..., min_length=5, max_length=8000)


class AnswerEvaluation(BaseModel):
    question_id: int
    score: int
    strengths: List[str]
    areas_for_improvement: List[str]
    ideal_answer_outline: str
    feedback: str
    overall_score: int = 0
    summary_feedback: str = ""


class InterviewSessionOut(BaseModel):
    id: int
    user_id: int
    role_title: str
    difficulty_level: str
    questions_data: List[InterviewQuestion]
    submissions_data: List[dict]
    overall_score: int
    summary_feedback: str
    created_at: datetime.datetime
    is_demo_mode: bool = False
    ai_status_message: str = ""

    model_config = ConfigDict(from_attributes=True)
