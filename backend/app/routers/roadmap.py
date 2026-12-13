import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.profile import Profile
from backend.app.models.roadmap import Roadmap
from backend.app.schemas.roadmap import (
    RoadmapGenerateRequest,
    RoadmapOut,
    RoadmapSummaryOut,
    TaskToggleRequest,
)
from backend.app.services.auth_service import get_current_user
from backend.app.services.ai_service import generate_learning_roadmap
from backend.app.routers.profile import compute_user_readiness

router = APIRouter(prefix="/roadmap", tags=["Learning Roadmap"])


def _safe_json_list(raw: str) -> list:
    try:
        parsed = json.loads(raw or "[]")
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


def format_roadmap_out(rm: Roadmap, ai_status_message: str = "") -> dict:
    completed = _safe_json_list(rm.completed_task_ids)
    weeks = _safe_json_list(rm.weeks_data)

    for w in weeks:
        for t in w.get("tasks", []):
            t["completed"] = t.get("id") in completed

    return {
        "id": rm.id,
        "user_id": rm.user_id,
        "target_role": rm.target_role,
        "duration_weeks": rm.duration_weeks,
        "summary": rm.summary or "",
        "weeks_data": weeks,
        "completed_task_ids": completed,
        "progress_percentage": rm.progress_percentage or 0.0,
        "created_at": rm.created_at,
        "is_demo_mode": False,
        "ai_status_message": ai_status_message,
    }


@router.post("/generate", response_model=RoadmapOut)
def create_roadmap(
    req: RoadmapGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    user_skills = _safe_json_list(profile.skills) if profile else []

    ai_result = generate_learning_roadmap(
        target_role=req.target_role.strip(),
        duration_weeks=req.duration_weeks or 8,
        current_level=req.current_level or "Beginner to Intermediate",
        user_skills=user_skills,
        focus_areas=req.specific_focus_areas or [],
    )

    new_roadmap = Roadmap(
        user_id=current_user.id,
        target_role=ai_result.get("target_role", req.target_role.strip()),
        duration_weeks=ai_result.get("duration_weeks", req.duration_weeks or 8),
        summary=ai_result.get("summary", ""),
        weeks_data=json.dumps(ai_result.get("weeks_data", [])),
        completed_task_ids="[]",
        progress_percentage=0.0,
    )
    db.add(new_roadmap)
    db.commit()
    db.refresh(new_roadmap)

    return format_roadmap_out(new_roadmap, ai_result.get("ai_status_message", ""))


@router.get("/current", response_model=Optional[RoadmapOut])
def get_current_roadmap(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rm = (
        db.query(Roadmap)
        .filter(Roadmap.user_id == current_user.id)
        .order_by(Roadmap.created_at.desc())
        .first()
    )
    if not rm:
        return None
    return format_roadmap_out(rm)


@router.get("/history", response_model=List[RoadmapSummaryOut])
def get_roadmap_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    roadmaps = (
        db.query(Roadmap)
        .filter(Roadmap.user_id == current_user.id)
        .order_by(Roadmap.created_at.desc())
        .all()
    )
    return [
        {
            "id": rm.id,
            "target_role": rm.target_role,
            "duration_weeks": rm.duration_weeks,
            "progress_percentage": rm.progress_percentage or 0.0,
            "created_at": rm.created_at,
        }
        for rm in roadmaps
    ]


@router.get("/{roadmap_id}", response_model=RoadmapOut)
def get_roadmap_by_id(
    roadmap_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rm = (
        db.query(Roadmap)
        .filter(Roadmap.id == roadmap_id, Roadmap.user_id == current_user.id)
        .first()
    )
    if not rm:
        raise HTTPException(status_code=404, detail="Roadmap not found.")
    return format_roadmap_out(rm)


@router.delete("/{roadmap_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_roadmap(
    roadmap_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rm = (
        db.query(Roadmap)
        .filter(Roadmap.id == roadmap_id, Roadmap.user_id == current_user.id)
        .first()
    )
    if not rm:
        raise HTTPException(status_code=404, detail="Roadmap not found.")
    db.delete(rm)
    db.commit()
    return None


@router.post("/toggle-task", response_model=RoadmapOut)
def toggle_task(
    req: TaskToggleRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Roadmap).filter(Roadmap.user_id == current_user.id)
    if req.roadmap_id is not None:
        rm = query.filter(Roadmap.id == req.roadmap_id).first()
    else:
        rm = query.order_by(Roadmap.created_at.desc()).first()

    if not rm:
        raise HTTPException(status_code=404, detail="No active roadmap found.")

    weeks = _safe_json_list(rm.weeks_data)
    valid_task_ids = {t.get("id") for w in weeks for t in w.get("tasks", []) if t.get("id")}
    if req.task_id not in valid_task_ids:
        raise HTTPException(status_code=404, detail=f"Task '{req.task_id}' not found in this roadmap.")

    completed_ids = [tid for tid in _safe_json_list(rm.completed_task_ids) if tid in valid_task_ids]
    if req.completed:
        if req.task_id not in completed_ids:
            completed_ids.append(req.task_id)
    else:
        if req.task_id in completed_ids:
            completed_ids.remove(req.task_id)

    total_tasks = len(valid_task_ids)
    pct = round((len(completed_ids) / total_tasks * 100), 1) if total_tasks > 0 else 0.0

    rm.completed_task_ids = json.dumps(completed_ids)
    rm.progress_percentage = pct
    db.flush()

    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if profile:
        profile.readiness_score = compute_user_readiness(db, current_user.id, profile)

    db.commit()
    db.refresh(rm)

    return format_roadmap_out(rm)
