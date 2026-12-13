import json
from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.profile import Profile
from backend.app.models.resume import Resume
from backend.app.models.roadmap import Roadmap
from backend.app.models.chat import ChatMessage
from backend.app.schemas.chat import ChatMessageRequest, ChatMessageOut, ChatResponseOut
from backend.app.services.auth_service import get_current_user
from backend.app.services.ai_service import generate_career_guidance_reply

router = APIRouter(prefix="/chat", tags=["AI Career Coach"])


def _safe_json_list(raw: str) -> list:
    try:
        parsed = json.loads(raw or "[]")
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return []


@router.get("/history", response_model=List[ChatMessageOut])
def get_chat_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.created_at.asc(), ChatMessage.id.asc())
        .limit(50)
        .all()
    )


@router.post("/message", response_model=ChatResponseOut)
def send_chat_message(
    req: ChatMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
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

    recent_msgs = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.created_at.desc(), ChatMessage.id.desc())
        .limit(8)
        .all()
    )
    recent_history = [{"role": m.role, "content": m.content} for m in reversed(recent_msgs)]

    user_context = {
        "full_name": current_user.full_name,
        "education": profile.education if profile else "",
        "current_role": profile.current_role if profile else "",
        "experience_years": profile.experience_years if profile else 0,
        "skills": _safe_json_list(profile.skills) if profile else [],
        "interests": _safe_json_list(profile.interests) if profile else [],
        "career_goals": _safe_json_list(profile.career_goals) if profile else [],
        "roadmap_role": active_roadmap.target_role if active_roadmap else "None",
        "roadmap_progress": active_roadmap.progress_percentage if active_roadmap else 0,
        "ats_score": latest_resume.ats_score if latest_resume else "No resume uploaded",
    }

    assistant_reply = generate_career_guidance_reply(
        user_message=req.message,
        user_context=user_context,
        recent_history=recent_history,
    )

    user_msg = ChatMessage(user_id=current_user.id, role="user", content=req.message)
    assistant_msg = ChatMessage(user_id=current_user.id, role="assistant", content=assistant_reply)
    db.add(user_msg)
    db.add(assistant_msg)
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }


@router.delete("/history", status_code=status.HTTP_204_NO_CONTENT)
def clear_chat_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id).delete()
    db.commit()
    return None
