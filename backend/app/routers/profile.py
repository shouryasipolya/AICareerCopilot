import json
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.profile import Profile
from backend.app.models.resume import Resume
from backend.app.models.roadmap import Roadmap
from backend.app.models.interview import InterviewSession
from backend.app.schemas.profile import ProfileUpdate, ProfileOut
from backend.app.services.auth_service import get_current_user

router = APIRouter(prefix="/profile", tags=["User Profile"])


def _clean_str_list(items: List[str]) -> List[str]:
    return list(dict.fromkeys(item.strip() for item in items if item and item.strip()))


def _safe_json_list(raw: str) -> List[str]:
    try:
        parsed = json.loads(raw or "[]")
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


def compute_user_readiness(db: Session, user_id: int, profile: Profile) -> int:
    """Compute a deterministic readiness score (0-100) from profile completeness and career activity."""
    score = 30
    skills = _safe_json_list(profile.skills)
    interests = _safe_json_list(profile.interests)
    goals = _safe_json_list(profile.career_goals)

    if (profile.education or "").strip():
        score += 10
    if (profile.current_role or "").strip():
        score += 10
    if (profile.bio or "").strip():
        score += 5
    if len(skills) >= 3:
        score += 10
    if len(skills) >= 6:
        score += 5
    if interests or goals:
        score += 10

    latest_resume = db.query(Resume).filter(Resume.user_id == user_id).order_by(Resume.created_at.desc()).first()
    if latest_resume:
        score += 10 if (latest_resume.ats_score or 0) >= 70 else 5

    active_roadmap = db.query(Roadmap).filter(Roadmap.user_id == user_id).order_by(Roadmap.created_at.desc()).first()
    if active_roadmap and (active_roadmap.progress_percentage or 0) > 0:
        score += min(5, int((active_roadmap.progress_percentage or 0) // 20))

    interviews = db.query(InterviewSession).filter(InterviewSession.user_id == user_id).all()
    if any((i.overall_score or 0) > 0 for i in interviews):
        score += 5

    return min(100, score)


def _format_profile_out(user: User, profile: Profile) -> dict:
    return {
        "id": profile.id,
        "user_id": profile.user_id,
        "full_name": user.full_name,
        "email": user.email,
        "education": profile.education or "",
        "current_role": profile.current_role or "",
        "experience_years": profile.experience_years or 0.0,
        "skills": _safe_json_list(profile.skills),
        "interests": _safe_json_list(profile.interests),
        "career_goals": _safe_json_list(profile.career_goals),
        "target_industry": profile.target_industry or "",
        "preferred_locations": profile.preferred_locations or "",
        "bio": profile.bio or "",
        "readiness_score": profile.readiness_score or 40,
        "updated_at": profile.updated_at,
    }


@router.get("/me", response_model=ProfileOut)
def get_my_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        profile = Profile(user_id=current_user.id, readiness_score=40)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    computed = compute_user_readiness(db, current_user.id, profile)
    if profile.readiness_score != computed:
        profile.readiness_score = computed
        db.commit()
        db.refresh(profile)

    return _format_profile_out(current_user, profile)


@router.put("/me", response_model=ProfileOut)
def update_my_profile(
    profile_in: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        profile = Profile(user_id=current_user.id)
        db.add(profile)

    if profile_in.full_name is not None:
        current_user.full_name = profile_in.full_name.strip()
    if profile_in.education is not None:
        profile.education = profile_in.education.strip()
    if profile_in.current_role is not None:
        profile.current_role = profile_in.current_role.strip()
    if profile_in.experience_years is not None:
        profile.experience_years = max(0.0, profile_in.experience_years)
    if profile_in.skills is not None:
        profile.skills = json.dumps(_clean_str_list(profile_in.skills))
    if profile_in.interests is not None:
        profile.interests = json.dumps(_clean_str_list(profile_in.interests))
    if profile_in.career_goals is not None:
        profile.career_goals = json.dumps(_clean_str_list(profile_in.career_goals))
    if profile_in.target_industry is not None:
        profile.target_industry = profile_in.target_industry.strip()
    if profile_in.preferred_locations is not None:
        profile.preferred_locations = profile_in.preferred_locations.strip()
    if profile_in.bio is not None:
        profile.bio = profile_in.bio.strip()

    db.flush()
    profile.readiness_score = compute_user_readiness(db, current_user.id, profile)
    db.commit()
    db.refresh(profile)
    db.refresh(current_user)

    return _format_profile_out(current_user, profile)
