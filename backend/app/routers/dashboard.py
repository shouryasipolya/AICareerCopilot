import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.profile import Profile
from backend.app.models.resume import Resume
from backend.app.models.roadmap import Roadmap
from backend.app.models.interview import InterviewSession
from backend.app.models.career import CareerRecommendation
from backend.app.models.chat import ChatMessage
from backend.app.services.auth_service import get_current_user
from backend.app.services.ai_service import get_ai_status
from backend.app.routers.profile import compute_user_readiness

router = APIRouter(prefix="/dashboard", tags=["Dashboard Overview"])


def _safe_json_list(raw: str) -> list:
    try:
        parsed = json.loads(raw or "[]")
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


@router.get("/overview")
def get_dashboard_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        profile = Profile(user_id=current_user.id, readiness_score=40)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    latest_resume = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.created_at.desc())
        .first()
    )
    active_roadmap = (
        db.query(Roadmap)
        .filter(Roadmap.user_id == current_user.id)
        .order_by(Roadmap.created_at.desc())
        .first()
    )
    interviews = db.query(InterviewSession).filter(InterviewSession.user_id == current_user.id).all()
    career_recs_count = (
        db.query(CareerRecommendation).filter(CareerRecommendation.user_id == current_user.id).count()
    )
    chat_messages_count = db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id).count()

    skills = _safe_json_list(profile.skills)
    goals = _safe_json_list(profile.career_goals)

    interview_scores = [i.overall_score for i in interviews if i.overall_score > 0]
    avg_interview_score = int(round(sum(interview_scores) / len(interview_scores))) if interview_scores else 0

    readiness_score = compute_user_readiness(db, current_user.id, profile)
    if profile.readiness_score != readiness_score:
        profile.readiness_score = readiness_score
        db.commit()

    next_steps = []
    if len(skills) < 3 or not (profile.education or "").strip():
        next_steps.append(
            {
                "title": "Complete your profile skills and education background",
                "type": "profile",
                "badge": "Setup",
                "link": "/profile",
            }
        )

    if not latest_resume:
        next_steps.append(
            {
                "title": "Upload your resume for AI ATS evaluation",
                "type": "resume",
                "badge": "High Priority",
                "link": "/resume",
            }
        )
    else:
        next_steps.append(
            {
                "title": f"Review ATS feedback ({latest_resume.ats_score}% score on {latest_resume.filename})",
                "type": "resume",
                "badge": "Analyzed",
                "link": "/resume",
            }
        )

    if not active_roadmap:
        next_steps.append(
            {
                "title": "Generate a personalized week-by-week learning roadmap",
                "type": "roadmap",
                "badge": "Recommended",
                "link": "/roadmap",
            }
        )
    else:
        next_steps.append(
            {
                "title": f"Continue {active_roadmap.target_role} roadmap ({int(active_roadmap.progress_percentage or 0)}% complete)",
                "type": "roadmap",
                "badge": "In Progress",
                "link": "/roadmap",
            }
        )

    if len(interviews) == 0:
        next_steps.append(
            {
                "title": "Start your first AI mock interview session",
                "type": "interview",
                "badge": "Practice",
                "link": "/interview",
            }
        )
    else:
        next_steps.append(
            {
                "title": f"Continue mock interview prep (Avg score: {avg_interview_score}%)",
                "type": "interview",
                "badge": "Active",
                "link": "/interview",
            }
        )

    return {
        "user": {
            "id": current_user.id,
            "full_name": current_user.full_name,
            "email": current_user.email,
            "current_role": profile.current_role or "",
            "target_goal": goals[0] if goals else (profile.current_role or ""),
        },
        "readiness_score": readiness_score,
        "skills_count": len(skills),
        "skills": skills[:10],
        "latest_resume": {
            "uploaded": True,
            "filename": latest_resume.filename,
            "ats_score": latest_resume.ats_score,
            "career_fit_score": latest_resume.career_fit_score,
            "created_at": latest_resume.created_at,
        }
        if latest_resume
        else None,
        "active_roadmap": {
            "id": active_roadmap.id,
            "target_role": active_roadmap.target_role,
            "progress_percentage": active_roadmap.progress_percentage or 0.0,
            "duration_weeks": active_roadmap.duration_weeks,
        }
        if active_roadmap
        else None,
        "interview_stats": {
            "sessions_count": len(interviews),
            "average_score": avg_interview_score,
        },
        "career_recommendations_count": career_recs_count,
        "chat_messages_count": chat_messages_count,
        "recommended_next_steps": next_steps,
        "ai_status": get_ai_status(),
    }
