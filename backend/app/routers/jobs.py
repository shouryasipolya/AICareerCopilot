from typing import Optional
from fastapi import APIRouter, Query
from backend.app.services.job_service import fetch_jobs

router = APIRouter(prefix="/jobs", tags=["Job Recommendations"])

@router.get("/")
def get_job_recommendations(
    query: Optional[str] = Query(default="software engineer", description="Target job title or skill"),
    limit: Optional[int] = Query(default=10, ge=1, le=25)
):
    """
    Returns authentic job opportunities fetched from public career APIs
    and verified corporate career portals, with provenance labeling.
    """
    return fetch_jobs(query=query, limit=limit)
