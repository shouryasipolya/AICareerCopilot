import json
import os
import re
import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from backend.app.config import settings
from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.resume import Resume
from backend.app.models.profile import Profile
from backend.app.schemas.resume import ResumeAnalysisResult, ResumeOut
from backend.app.services.auth_service import get_current_user
from backend.app.services.resume_parser import extract_resume_text, extract_keywords_heuristics
from backend.app.services.ai_service import analyze_resume_ai
from backend.app.routers.profile import compute_user_readiness

router = APIRouter(prefix="/resume", tags=["Resume Analyzer"])

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc"}


def _sanitize_filename(raw_name: str) -> str:
    base = os.path.basename(raw_name or "").strip()
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return cleaned or "resume.pdf"


def _safe_json_load(raw: str, default):
    try:
        return json.loads(raw) if raw else default
    except Exception:
        return default


def _remove_file_quietly(path: str) -> None:
    try:
        if path and os.path.exists(path):
            os.remove(path)
    except OSError:
        pass


@router.post("/upload", response_model=ResumeAnalysisResult)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a valid resume file.",
        )

    original_filename = _sanitize_filename(file.filename)
    file_ext = os.path.splitext(original_filename)[1].lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format '{file_ext}'. Allowed formats: .pdf, .docx, .doc",
        )

    content = await file.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB}MB.",
        )

    safe_disk_name = f"{uuid.uuid4().hex}_{original_filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, safe_disk_name)
    with open(file_path, "wb") as f:
        f.write(content)

    try:
        try:
            extracted_text = extract_resume_text(file_path, original_filename)
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Could not extract readable text from document: {str(e)}",
            )

        if not extracted_text.strip():
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="The uploaded document contains no readable text. Please upload a text-based PDF or Word document.",
            )

        detected_skills = extract_keywords_heuristics(extracted_text)
        analysis = analyze_resume_ai(extracted_text, detected_skills)
    except Exception:
        _remove_file_quietly(file_path)
        raise

    new_resume = Resume(
        user_id=current_user.id,
        filename=original_filename,
        file_path=file_path,
        extracted_text=extracted_text[:10000],
        career_fit_score=analysis.get("career_fit_score", 0),
        ats_score=analysis.get("ats_score", 0),
        skills=json.dumps(analysis.get("extracted_skills", detected_skills)),
        strengths=json.dumps(analysis.get("strengths", [])),
        weaknesses=json.dumps(analysis.get("weaknesses", [])),
        suggestions=json.dumps(analysis.get("suggestions", [])),
        experience_summary=analysis.get("experience_summary", ""),
        projects_summary=analysis.get("projects_summary", ""),
        full_analysis=json.dumps(analysis),
    )
    db.add(new_resume)
    db.flush()

    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if profile:
        curr_skills = _safe_json_load(profile.skills, [])
        all_skills = list(dict.fromkeys(curr_skills + analysis.get("extracted_skills", [])))
        profile.skills = json.dumps(all_skills)
        profile.readiness_score = compute_user_readiness(db, current_user.id, profile)

    db.commit()
    db.refresh(new_resume)

    analysis["id"] = new_resume.id
    analysis["filename"] = new_resume.filename
    return analysis


@router.get("/history", response_model=List[ResumeOut])
def get_resume_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resumes = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.created_at.desc())
        .all()
    )
    results = []
    for r in resumes:
        full_data = _safe_json_load(r.full_analysis, {})
        results.append(
            {
                "id": r.id,
                "user_id": r.user_id,
                "filename": r.filename,
                "career_fit_score": r.career_fit_score,
                "ats_score": r.ats_score,
                "skills": _safe_json_load(r.skills, []),
                "strengths": _safe_json_load(r.strengths, []),
                "weaknesses": _safe_json_load(r.weaknesses, []),
                "suggestions": _safe_json_load(r.suggestions, []),
                "experience_summary": r.experience_summary or "",
                "projects_summary": r.projects_summary or "",
                "recommended_roles": full_data.get("recommended_roles", []),
                "created_at": r.created_at,
            }
        )
    return results


@router.get("/{resume_id}")
def get_resume_detail(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    r = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Resume record not found.")
    data = _safe_json_load(r.full_analysis, {})
    data["id"] = r.id
    data["filename"] = r.filename
    return data


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    r = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Resume record not found.")
    _remove_file_quietly(r.file_path)
    db.delete(r)
    db.commit()
    return None
