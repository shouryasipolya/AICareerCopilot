import logging
from typing import Any, Dict, List
from urllib.parse import quote_plus
import requests

logger = logging.getLogger("uvicorn.error")


def _build_portal_links(query: str) -> List[Dict[str, str]]:
    encoded = quote_plus(query or "software engineer")
    return [
        {
            "name": "Remotive Remote Jobs",
            "url": f"https://remotive.com/remote-jobs/software-dev?search={encoded}",
        },
        {
            "name": "LinkedIn Jobs",
            "url": f"https://www.linkedin.com/jobs/search/?keywords={encoded}",
        },
        {
            "name": "Indeed",
            "url": f"https://www.indeed.com/jobs?q={encoded}",
        },
    ]


def _normalize_remotive_jobs(jobs_list: List[Dict[str, Any]], limit: int) -> List[Dict[str, Any]]:
    normalized = []
    for item in jobs_list[:limit]:
        normalized.append(
            {
                "id": str(item.get("id")),
                "title": item.get("title") or "Software Engineer",
                "company_name": item.get("company_name") or "Company",
                "candidate_required_location": item.get("candidate_required_location") or "Remote",
                "job_type": item.get("job_type") or "Full Time",
                "publication_date": (item.get("publication_date") or "")[:10],
                "salary": item.get("salary") or "Not disclosed",
                "url": item.get("url") or "https://remotive.com",
                "company_logo_url": item.get("company_logo") or "",
                "tags": (item.get("tags") or [])[:5],
                "listing_type": "Verified Live Job",
                "verified": True,
            }
        )
    return normalized


def fetch_jobs(query: str = "software engineer", limit: int = 10) -> Dict[str, Any]:
    """
    Fetches live remote tech job listings from the public Remotive Jobs API.
    If the live API is unreachable, returns an explicit offline status and direct
    search links to external job boards rather than fabricated job listings.
    """
    clean_query = (query or "software engineer").strip() or "software engineer"
    portal_links = _build_portal_links(clean_query)

    try:
        url = f"https://remotive.com/api/remote-jobs?search={quote_plus(clean_query)}&limit={limit}"
        response = requests.get(url, timeout=6)
        response.raise_for_status()
        data = response.json()
        jobs_list = data.get("jobs", [])

        # If strict search returned nothing, try software-dev category filtered by keywords
        if not jobs_list:
            cat_url = f"https://remotive.com/api/remote-jobs?category=software-dev&limit=50"
            cat_resp = requests.get(cat_url, timeout=6)
            if cat_resp.status_code == 200:
                terms = [t.lower() for t in clean_query.split() if len(t) > 1]
                all_cat_jobs = cat_resp.json().get("jobs", [])
                jobs_list = [
                    j
                    for j in all_cat_jobs
                    if any(
                        term in (j.get("title", "") + " " + " ".join(j.get("tags") or [])).lower()
                        for term in terms
                    )
                ]

        real_jobs = _normalize_remotive_jobs(jobs_list, limit)
        notice = (
            f"Showing {len(real_jobs)} live listings from Remotive for '{clean_query}'."
            if real_jobs
            else f"No live Remotive listings matched '{clean_query}'. Try broader keywords or explore the job portals below."
        )
        return {
            "source": "Remotive Live Job Feed",
            "is_live_api": True,
            "query": clean_query,
            "jobs": real_jobs,
            "portal_links": portal_links,
            "notice": notice,
        }
    except Exception as e:
        logger.warning(f"Could not reach Remotive live job API: {type(e).__name__}")
        return {
            "source": "Live Job Feed Unavailable",
            "is_live_api": False,
            "query": clean_query,
            "jobs": [],
            "portal_links": portal_links,
            "notice": (
                "Unable to reach the Remotive public job API right now (network unavailable or timed out). "
                "Use the direct job board search links below or retry."
            ),
        }
