import io
import json
from unittest.mock import patch
from docx import Document
from backend.app.config import settings


def _register_and_login(client, email: str, full_name: str, password: str = "SecurePassword123!"):
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": email, "full_name": full_name, "password": password},
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}, reg.json()["user"]


def test_root_health_and_ai_status(client):
    res_root = client.get("/")
    assert res_root.status_code == 200
    root_data = res_root.json()
    assert root_data["service"] == "AI Career Copilot"
    assert root_data["database_connected"] is True

    res_health = client.get("/health")
    assert res_health.status_code == 200
    health = res_health.json()
    assert health["status"] == "healthy"
    assert health["database_connected"] is True
    assert health["ai_configured"] is False

    res_ai = client.get("/api/v1/ai/status")
    assert res_ai.status_code == 200
    assert res_ai.json()["ai_configured"] is False


def test_auth_workflows_and_validation(client):
    # Invalid inputs
    bad_name = client.post(
        "/api/v1/auth/register",
        json={"email": "badname@example.com", "full_name": "   ", "password": "Password123"},
    )
    assert bad_name.status_code == 422

    short_pw = client.post(
        "/api/v1/auth/register",
        json={"email": "shortpw@example.com", "full_name": "Valid Name", "password": "123"},
    )
    assert short_pw.status_code == 422

    # Register
    headers, user = _register_and_login(client, "alice@example.com", "Alice Engineer")
    assert user["email"] == "alice@example.com"

    # Duplicate email rejected
    dup = client.post(
        "/api/v1/auth/register",
        json={"email": "ALICE@example.com", "full_name": "Alice Two", "password": "Password123!"},
    )
    assert dup.status_code == 400

    # Wrong password rejected
    wrong_pw = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "WrongPassword!"},
    )
    assert wrong_pw.status_code == 401

    # Valid login
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "SecurePassword123!"},
    )
    assert login.status_code == 200
    assert "access_token" in login.json()

    # Protected route checks
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"}).status_code == 401
    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "alice@example.com"


def test_profile_crud_and_readiness(client):
    headers, _ = _register_and_login(client, "profile.user@example.com", "Profile User")

    get_res = client.get("/api/v1/profile/me", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["readiness_score"] == 30

    update_res = client.put(
        "/api/v1/profile/me",
        headers=headers,
        json={
            "full_name": "Profile Updated",
            "education": "B.S. Computer Science",
            "current_role": "Backend Developer",
            "experience_years": 2.0,
            "skills": ["Python", "FastAPI", "SQL", "Docker", "Git", "Redis"],
            "interests": ["Distributed Systems", "AI Engineering"],
            "career_goals": ["Senior Backend Engineer"],
            "target_industry": "SaaS",
            "preferred_locations": "Remote",
            "bio": "Building reliable backend APIs.",
        },
    )
    assert update_res.status_code == 200
    data = update_res.json()
    assert data["full_name"] == "Profile Updated"
    assert data["preferred_locations"] == "Remote"
    assert "FastAPI" in data["skills"]
    assert data["readiness_score"] == 80


def test_ai_endpoints_fail_honestly_when_key_missing(client):
    headers, _ = _register_and_login(client, "noai@example.com", "No Key User")
    settings.GEMINI_API_KEY = ""

    # Career recommendations without key -> 503
    career_res = client.post("/career", json={"target_role": "Backend Engineer"})
    assert career_res.status_code == 503
    assert career_res.json()["error_code"] == "AI_KEY_MISSING"

    # Roadmap generation without key -> 503
    rm_res = client.post(
        "/api/v1/roadmap/generate",
        headers=headers,
        json={"target_role": "Backend Engineer", "duration_weeks": 4},
    )
    assert rm_res.status_code == 503

    # Interview start without key -> 503
    iv_res = client.post(
        "/api/v1/interview/start",
        headers=headers,
        json={"role_title": "Backend Engineer", "difficulty_level": "Junior", "question_count": 3},
    )
    assert iv_res.status_code == 503

    # Chat message without key -> 503
    chat_res = client.post(
        "/api/v1/chat/message",
        headers=headers,
        json={"message": "What skills should I learn next?"},
    )
    assert chat_res.status_code == 503

    # Current roadmap returns null when none exists (does not fabricate one)
    curr_rm = client.get("/api/v1/roadmap/current", headers=headers)
    assert curr_rm.status_code == 200
    assert curr_rm.json() is None


def test_ai_workflows_and_user_isolation(client):
    headers_a, _ = _register_and_login(client, "usera@example.com", "User Alpha")
    headers_b, _ = _register_and_login(client, "userb@example.com", "User Beta")

    # Populate User A profile
    client.put(
        "/api/v1/profile/me",
        headers=headers_a,
        json={
            "education": "B.Tech CS",
            "current_role": "Software Engineer",
            "skills": ["Python", "FastAPI", "React", "SQL"],
            "career_goals": ["Full Stack Architect"],
        },
    )

    # 1. Resume upload with mocked Gemini response
    doc = Document()
    doc.add_heading("User Alpha - Software Engineer", 0)
    doc.add_paragraph("Skills: Python, FastAPI, React, Docker, SQL, Git.")
    doc.add_paragraph("Experience: Built REST APIs and microservices.")
    doc_io = io.BytesIO()
    doc.save(doc_io)
    doc_io.seek(0)

    mock_resume_json = json.dumps(
        {
            "career_fit_score": 84,
            "ats_score": 81,
            "extracted_skills": ["Python", "FastAPI", "React", "Docker"],
            "strengths": ["Strong Python & FastAPI backend experience"],
            "weaknesses": ["Add quantified latency/throughput metrics"],
            "suggestions": ["Include specific API response time improvements"],
            "experience_summary": "Backend and full-stack software engineering experience.",
            "projects_summary": "Built REST APIs and microservices.",
            "recommended_roles": ["Backend Engineer", "Full Stack Engineer"],
        }
    )

    with patch("backend.app.services.ai_service.call_gemini", return_value=mock_resume_json) as mock_call:
        upload_res = client.post(
            "/api/v1/resume/upload",
            headers=headers_a,
            files={
                "file": (
                    "alpha_resume.docx",
                    doc_io,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert upload_res.status_code == 200
        assert mock_call.called
        assert "alpha_resume.docx" in upload_res.json()["filename"]
        assert upload_res.json()["ats_score"] == 81
        resume_id = upload_res.json()["id"]

    # User B cannot access or delete User A's resume
    assert client.get(f"/api/v1/resume/{resume_id}", headers=headers_b).status_code == 404
    assert client.delete(f"/api/v1/resume/{resume_id}", headers=headers_b).status_code == 404

    # 2. Career recommendations
    mock_career_json = json.dumps(
        {
            "top_recommendations": [
                {
                    "role_title": "Full Stack Engineer",
                    "match_percentage": 88,
                    "salary_range": "$95k - $140k",
                    "job_market_growth": "High (+18%)",
                    "why_fit": ["Matches Python, FastAPI, and React skills"],
                    "missing_skills": ["Kubernetes", "Redis"],
                    "suitable_alternatives": ["Backend Engineer"],
                    "key_responsibilities": ["Build APIs and React UIs"],
                }
            ],
            "overall_skill_gap_summary": "Strong foundation; focus on Kubernetes and caching.",
            "actionable_next_steps": ["Deploy a containerized FastAPI + Redis service"],
        }
    )

    with patch("backend.app.services.ai_service.call_gemini", return_value=mock_career_json) as mock_call:
        career_res = client.post(
            "/api/v1/career/",
            headers=headers_a,
            json={"target_role": "Full Stack Engineer"},
        )
        assert career_res.status_code == 200
        prompt_sent = mock_call.call_args[0][0]
        assert "FastAPI" in prompt_sent
        assert career_res.json()["top_recommendations"][0]["role_title"] == "Full Stack Engineer"

    assert len(client.get("/api/v1/career/history", headers=headers_a).json()) == 1
    assert len(client.get("/api/v1/career/history", headers=headers_b).json()) == 0

    # 3. Roadmap generation & task toggling
    mock_roadmap_json = json.dumps(
        {
            "target_role": "Full Stack Engineer",
            "duration_weeks": 2,
            "summary": "2-week focused track on containers and caching.",
            "weeks_data": [
                {
                    "week_number": 1,
                    "theme": "Docker & Containers",
                    "objectives": ["Write multi-stage Dockerfiles"],
                    "tasks": [
                        {
                            "id": "w1_t1",
                            "title": "Containerize FastAPI service",
                            "completed": False,
                            "resource_type": "Documentation",
                            "resource_url": "https://docs.docker.com",
                        },
                        {
                            "id": "w1_t2",
                            "title": "Configure Docker Compose",
                            "completed": False,
                            "resource_type": "Practice",
                            "resource_url": "https://docs.docker.com/compose/",
                        },
                    ],
                    "mini_project": "Multi-container FastAPI + DB stack",
                }
            ],
        }
    )

    with patch("backend.app.services.ai_service.call_gemini", return_value=mock_roadmap_json):
        rm_res = client.post(
            "/api/v1/roadmap/generate",
            headers=headers_a,
            json={"target_role": "Full Stack Engineer", "duration_weeks": 2, "current_level": "Intermediate"},
        )
        assert rm_res.status_code == 200
        rm_id = rm_res.json()["id"]

    toggle_res = client.post(
        "/api/v1/roadmap/toggle-task",
        headers=headers_a,
        json={"task_id": "w1_t1", "completed": True, "roadmap_id": rm_id},
    )
    assert toggle_res.status_code == 200
    assert toggle_res.json()["progress_percentage"] == 50.0

    # Invalid task ID returns 404
    bad_task = client.post(
        "/api/v1/roadmap/toggle-task",
        headers=headers_a,
        json={"task_id": "nonexistent", "completed": True, "roadmap_id": rm_id},
    )
    assert bad_task.status_code == 404

    # User B cannot access User A's roadmap
    assert client.get(f"/api/v1/roadmap/{rm_id}", headers=headers_b).status_code == 404

    # 4. Mock interview flow
    mock_questions_json = json.dumps(
        {
            "questions": [
                {
                    "id": 1,
                    "category": "Technical",
                    "question": "How do you prevent N+1 query issues in SQLAlchemy?",
                    "expected_key_points": ["Eager loading", "joinedload/selectinload", "Query profiling"],
                }
            ]
        }
    )
    mock_eval_json = json.dumps(
        {
            "score": 86,
            "strengths": ["Correctly identified eager loading strategies"],
            "areas_for_improvement": ["Mention SQL query logging for verification"],
            "ideal_answer_outline": "Use selectinload/joinedload and verify via SQL echo.",
            "feedback": "Strong database performance understanding.",
        }
    )

    with patch("backend.app.services.ai_service.call_gemini", return_value=mock_questions_json):
        iv_start = client.post(
            "/api/v1/interview/start",
            headers=headers_a,
            json={"role_title": "Backend Engineer", "difficulty_level": "Mid-Level", "question_count": 3},
        )
        assert iv_start.status_code == 200
        session_id = iv_start.json()["id"]

    with patch("backend.app.services.ai_service.call_gemini", return_value=mock_eval_json):
        iv_eval = client.post(
            "/api/v1/interview/evaluate",
            headers=headers_a,
            json={
                "session_id": session_id,
                "question_id": 1,
                "user_answer": "I use selectinload or joinedload in SQLAlchemy to eagerly fetch related records in bulk instead of per-row lazy queries.",
            },
        )
        assert iv_eval.status_code == 200
        assert iv_eval.json()["score"] == 86
        assert iv_eval.json()["overall_score"] == 86

    # User B cannot read User A's interview session
    assert client.get(f"/api/v1/interview/{session_id}", headers=headers_b).status_code == 404

    # 5. AI Career Coach Chat
    with patch("backend.app.services.ai_service.call_gemini", return_value="Focus on Docker and SQL indexing next.") as mock_chat:
        chat_res = client.post(
            "/api/v1/chat/message",
            headers=headers_a,
            json={"message": "What should I study this week?"},
        )
        assert chat_res.status_code == 200
        assert "Docker" in chat_res.json()["assistant_message"]["content"]
        assert "Full Stack Engineer" in mock_chat.call_args[0][0]

    assert len(client.get("/api/v1/chat/history", headers=headers_a).json()) == 2
    assert len(client.get("/api/v1/chat/history", headers=headers_b).json()) == 0

    # 6. Dashboard Overview reflects real persisted state
    dash = client.get("/api/v1/dashboard/overview", headers=headers_a)
    assert dash.status_code == 200
    overview = dash.json()
    assert overview["latest_resume"]["ats_score"] == 81
    assert overview["active_roadmap"]["progress_percentage"] == 50.0
    assert overview["interview_stats"]["average_score"] == 86
    assert overview["chat_messages_count"] == 2

    # Clean up resume & roadmap via DELETE endpoints
    assert client.delete(f"/api/v1/resume/{resume_id}", headers=headers_a).status_code == 204
    assert client.delete(f"/api/v1/roadmap/{rm_id}", headers=headers_a).status_code == 204
    assert client.delete(f"/api/v1/interview/{session_id}", headers=headers_a).status_code == 204
    assert client.delete("/api/v1/chat/history", headers=headers_a).status_code == 204


def test_jobs_endpoint_live_and_offline_handling(client):
    class _FakeResp:
        status_code = 200

        def raise_for_status(self):
            pass

        def json(self):
            return {
                "jobs": [
                    {
                        "id": 999,
                        "title": "Senior Python Engineer",
                        "company_name": "Acme Cloud",
                        "candidate_required_location": "Remote",
                        "job_type": "full_time",
                        "publication_date": "2026-12-01T00:00:00",
                        "salary": "$130k",
                        "url": "https://remotive.com/remote-jobs/software-dev/999",
                        "company_logo": "",
                        "tags": ["Python", "FastAPI"],
                    }
                ]
            }

    with patch("backend.app.services.job_service.requests.get", return_value=_FakeResp()) as mock_get:
        res = client.get("/api/v1/jobs/?query=python&limit=5")
        assert res.status_code == 200
        data = res.json()
        assert data["is_live_api"] is True
        assert "search=python" in mock_get.call_args[0][0]
        assert data["jobs"][0]["title"] == "Senior Python Engineer"

    with patch("backend.app.services.job_service.requests.get", side_effect=OSError("offline")):
        offline_res = client.get("/api/v1/jobs/?query=python&limit=5")
        assert offline_res.status_code == 200
        offline_data = offline_res.json()
        assert offline_data["is_live_api"] is False
        assert offline_data["jobs"] == []
        assert len(offline_data["portal_links"]) >= 3
