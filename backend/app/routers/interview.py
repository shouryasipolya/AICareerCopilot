import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.profile import Profile
from backend.app.models.interview import InterviewSession
from backend.app.schemas.interview import (
    InterviewStartRequest,
    AnswerSubmissionRequest,
    AnswerEvaluation,
    InterviewSessionOut,
)
from backend.app.services.auth_service import get_current_user
from backend.app.services.ai_service import generate_interview_questions, evaluate_interview_answer
from backend.app.routers.profile import compute_user_readiness

router = APIRouter(prefix="/interview", tags=["Mock Interview"])


def _safe_json_list(raw: str) -> list:
    try:
        parsed = json.loads(raw or "[]")
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


@router.post("/start", response_model=InterviewSessionOut)
def start_interview_session(
    req: InterviewStartRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    user_skills = _safe_json_list(profile.skills) if profile else []

    ai_result = generate_interview_questions(
        role_title=req.role_title.strip(),
        difficulty=req.difficulty_level or "Mid-Level",
        count=req.question_count or 5,
        user_skills=user_skills,
    )

    questions = ai_result.get("questions", [])

    new_session = InterviewSession(
        user_id=current_user.id,
        role_title=req.role_title.strip(),
        difficulty_level=req.difficulty_level or "Mid-Level",
        questions_data=json.dumps(questions),
        submissions_data="[]",
        overall_score=0,
        summary_feedback="In progress...",
    )
    db.add(new_session)
    db.commit()
    db.refresh(new_session)

    return {
        "id": new_session.id,
        "user_id": new_session.user_id,
        "role_title": new_session.role_title,
        "difficulty_level": new_session.difficulty_level,
        "questions_data": questions,
        "submissions_data": [],
        "overall_score": 0,
        "summary_feedback": new_session.summary_feedback,
        "created_at": new_session.created_at,
        "is_demo_mode": False,
        "ai_status_message": ai_result.get("ai_status_message", ""),
    }


@router.post("/evaluate", response_model=AnswerEvaluation)
def evaluate_answer(
    req: AnswerSubmissionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == req.session_id,
            InterviewSession.user_id == current_user.id,
        )
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    questions = _safe_json_list(session.questions_data)
    target_q = next((q for q in questions if q.get("id") == req.question_id), None)
    if not target_q:
        raise HTTPException(status_code=404, detail=f"Question ID {req.question_id} not found in this session.")

    eval_result = evaluate_interview_answer(
        role_title=session.role_title,
        question=target_q.get("question", ""),
        user_answer=req.user_answer.strip(),
        expected_key_points=target_q.get("expected_key_points", []),
    )

    submissions = _safe_json_list(session.submissions_data)
    submissions = [s for s in submissions if s.get("question_id") != req.question_id]
    submission_entry = {
        "question_id": req.question_id,
        "question_text": target_q.get("question", ""),
        "user_answer": req.user_answer.strip(),
        "score": eval_result.get("score", 0),
        "strengths": eval_result.get("strengths", []),
        "areas_for_improvement": eval_result.get("areas_for_improvement", []),
        "ideal_answer_outline": eval_result.get("ideal_answer_outline", ""),
        "feedback": eval_result.get("feedback", ""),
    }
    submissions.append(submission_entry)

    avg_score = int(round(sum(s.get("score", 0) for s in submissions) / len(submissions))) if submissions else 0
    session.overall_score = avg_score
    session.summary_feedback = (
        f"Completed {len(submissions)}/{len(questions)} questions with an average score of {avg_score}%."
    )
    session.submissions_data = json.dumps(submissions)
    db.flush()

    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if profile:
        profile.readiness_score = compute_user_readiness(db, current_user.id, profile)

    db.commit()

    return {
        "question_id": req.question_id,
        "score": submission_entry["score"],
        "strengths": submission_entry["strengths"],
        "areas_for_improvement": submission_entry["areas_for_improvement"],
        "ideal_answer_outline": submission_entry["ideal_answer_outline"],
        "feedback": submission_entry["feedback"],
        "overall_score": session.overall_score,
        "summary_feedback": session.summary_feedback,
    }


@router.get("/history")
def get_interview_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.created_at.desc())
        .all()
    )

    return [
        {
            "id": s.id,
            "role_title": s.role_title,
            "difficulty_level": s.difficulty_level,
            "questions_count": len(_safe_json_list(s.questions_data)),
            "completed_count": len(_safe_json_list(s.submissions_data)),
            "overall_score": s.overall_score,
            "summary_feedback": s.summary_feedback,
            "created_at": s.created_at,
        }
        for s in sessions
    ]


@router.get("/{session_id}", response_model=InterviewSessionOut)
def get_interview_detail(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    s = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
        .first()
    )
    if not s:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    return {
        "id": s.id,
        "user_id": s.user_id,
        "role_title": s.role_title,
        "difficulty_level": s.difficulty_level,
        "questions_data": _safe_json_list(s.questions_data),
        "submissions_data": _safe_json_list(s.submissions_data),
        "overall_score": s.overall_score,
        "summary_feedback": s.summary_feedback,
        "created_at": s.created_at,
        "is_demo_mode": False,
    }


@router.delete("/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_interview_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    s = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
        .first()
    )
    if not s:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    db.delete(s)
    db.commit()
    return None
