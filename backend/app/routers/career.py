import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.profile import Profile
from backend.app.models.resume import Resume
from backend.app.models.career import CareerRecommendation
from backend.app.schemas.career import CareerAnalyzeRequest, CareerRecommendationOut
from backend.app.services.auth_service import get_current_user, get_optional_current_user
from backend.app.services.ai_service import generate_career_recommendations

router = APIRouter(prefix="/career", tags=["Career Guidance"])


def _safe_json_list(raw: str) -> list:
    try:
        parsed = json.loads(raw or "[]")
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


@router.post("/", response_model=CareerRecommendationOut)
def analyze_career_and_recommend(
    payload: Optional[CareerAnalyzeRequest] = None,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    """
    Analyzes user's profile/resume and target role to generate career recommendations,
    skill gaps, and actionable next steps via Google Gemini AI.
    """
    profile_data = {}

    if current_user:
        profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
        latest_resume = (
            db.query(Resume)
            .filter(Resume.user_id == current_user.id)
            .order_by(Resume.created_at.desc())
            .first()
        )

        if profile:
            profile_data["education"] = profile.education
            profile_data["current_role"] = profile.current_role
            profile_data["experience_years"] = profile.experience_years
            profile_data["skills"] = _safe_json_list(profile.skills)
            profile_data["interests"] = _safe_json_list(profile.interests)
            profile_data["career_goals"] = _safe_json_list(profile.career_goals)

        if latest_resume and latest_resume.extracted_text:
            profile_data["resume_text"] = latest_resume.extracted_text[:2000]

    if payload:
        if payload.education:
            profile_data["education"] = payload.education.strip()
        if payload.skills:
            profile_data["skills"] = list(
                dict.fromkeys(profile_data.get("skills", []) + [s.strip() for s in payload.skills if s.strip()])
            )
        if payload.interests:
            profile_data["interests"] = [i.strip() for i in payload.interests if i.strip()]
        if payload.career_goals:
            profile_data["career_goals"] = [g.strip() for g in payload.career_goals if g.strip()]
        if payload.target_role:
            profile_data["target_role"] = payload.target_role.strip()
        if payload.resume_text:
            profile_data["resume_text"] = payload.resume_text.strip()

    has_context = any(
        [
            profile_data.get("skills"),
            profile_data.get("target_role"),
            profile_data.get("education"),
            profile_data.get("resume_text"),
            profile_data.get("career_goals"),
        ]
    )
    if not has_context:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a target role or complete your profile skills before running career analysis.",
        )

    result = generate_career_recommendations(profile_data)

    if current_user:
        for rec in result.get("top_recommendations", []):
            career_rec = CareerRecommendation(
                user_id=current_user.id,
                role_title=rec.get("role_title", "Software Engineer"),
                match_percentage=rec.get("match_percentage", 75),
                reasons=json.dumps(rec.get("why_fit", [])),
                missing_skills=json.dumps(rec.get("missing_skills", [])),
                suitable_alternatives=json.dumps(rec.get("suitable_alternatives", [])),
                salary_range=rec.get("salary_range", "Market Competitive"),
                job_market_growth=rec.get("job_market_growth", "Steady Growth"),
                key_responsibilities=json.dumps(rec.get("key_responsibilities", [])),
            )
            db.add(career_rec)
        db.commit()

    return result


@router.get("/history")
def get_recommendation_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    recs = (
        db.query(CareerRecommendation)
        .filter(CareerRecommendation.user_id == current_user.id)
        .order_by(CareerRecommendation.created_at.desc())
        .limit(15)
        .all()
    )

    return [
        {
            "id": r.id,
            "role_title": r.role_title,
            "match_percentage": r.match_percentage,
            "salary_range": r.salary_range,
            "job_market_growth": r.job_market_growth,
            "reasons": _safe_json_list(r.reasons),
            "missing_skills": _safe_json_list(r.missing_skills),
            "suitable_alternatives": _safe_json_list(r.suitable_alternatives),
            "key_responsibilities": _safe_json_list(r.key_responsibilities),
            "created_at": r.created_at,
        }
        for r in recs
    ]
