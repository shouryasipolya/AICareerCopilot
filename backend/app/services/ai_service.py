import json
import logging
import re
from typing import Any, Dict, List, Optional
from backend.app.config import settings

logger = logging.getLogger("uvicorn.error")

_PLACEHOLDER_KEYS = {"", "your-gemini-api-key-here", "your_gemini_api_key_here", "changeme"}
_FALLBACK_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"]
_cached_client = None
_cached_api_key = None


class AIServiceError(Exception):
    """Raised when the external AI provider is unconfigured, unavailable, rate-limited, or returns invalid output."""

    def __init__(
        self,
        detail: str,
        status_code: int = 503,
        error_code: str = "AI_UNAVAILABLE",
    ):
        self.detail = detail
        self.status_code = status_code
        self.error_code = error_code
        super().__init__(detail)


def _get_api_key() -> str:
    return (settings.GEMINI_API_KEY or "").strip()


def is_ai_live() -> bool:
    key = _get_api_key()
    return bool(key) and key.lower() not in _PLACEHOLDER_KEYS


def get_ai_status() -> Dict[str, Any]:
    configured = is_ai_live()
    model = (settings.GEMINI_MODEL or "gemini-2.5-flash").strip()
    return {
        "ai_configured": configured,
        "provider": "Google Gemini",
        "model": model,
        "status_message": (
            f"Google Gemini ({model}) is configured and ready."
            if configured
            else "GEMINI_API_KEY is not configured. Add your key in backend/.env to enable AI features."
        ),
    }


def _get_client():
    global _cached_client, _cached_api_key
    key = _get_api_key()
    if not is_ai_live():
        raise AIServiceError(
            detail=(
                "Google Gemini API key is not configured. "
                "Add GEMINI_API_KEY=<your-api-key> to backend/.env and restart the backend server."
            ),
            status_code=503,
            error_code="AI_KEY_MISSING",
        )
    if _cached_client is None or _cached_api_key != key:
        from google import genai

        _cached_client = genai.Client(api_key=key)
        _cached_api_key = key
    return _cached_client


def clean_json_text(text: str) -> str:
    """Strip markdown code fences if a model wrapped output in ```json ... ```."""
    cleaned = (text or "").strip()
    match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", cleaned)
    if match:
        return match.group(1).strip()
    return cleaned


def _translate_provider_error(exc: Exception) -> AIServiceError:
    msg = str(exc)
    lower = msg.lower()

    if "api_key_invalid" in lower or "api key not valid" in lower or "401" in lower or "403" in lower or "permission" in lower:
        return AIServiceError(
            detail="Google Gemini rejected the configured API key. Verify GEMINI_API_KEY in backend/.env.",
            status_code=502,
            error_code="AI_INVALID_KEY",
        )
    if "429" in lower or "quota" in lower or "rate limit" in lower or "resource_exhausted" in lower:
        return AIServiceError(
            detail="Google Gemini rate limit or quota exceeded. Please wait a moment and try again.",
            status_code=429,
            error_code="AI_RATE_LIMITED",
        )
    if "timeout" in lower or "timed out" in lower or "connection" in lower or "network" in lower:
        return AIServiceError(
            detail="Could not reach Google Gemini API due to a network or timeout error. Please try again.",
            status_code=503,
            error_code="AI_NETWORK_ERROR",
        )
    return AIServiceError(
        detail="Google Gemini AI service encountered an upstream error. Please verify your API configuration and try again.",
        status_code=502,
        error_code="AI_PROVIDER_ERROR",
    )


def call_gemini(prompt: str, expect_json: bool = True, temperature: float = 0.4) -> str:
    """Invoke Google Gemini via google-genai SDK with structured error handling."""
    client = _get_client()
    from google.genai import types

    configured_model = (settings.GEMINI_MODEL or "gemini-2.5-flash").strip()
    candidate_models = [configured_model] + [m for m in _FALLBACK_MODELS if m != configured_model]

    config_kwargs: Dict[str, Any] = {"temperature": temperature}
    if expect_json:
        config_kwargs["response_mime_type"] = "application/json"
    gen_config = types.GenerateContentConfig(**config_kwargs)

    last_exc: Optional[Exception] = None
    for idx, model_name in enumerate(candidate_models):
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=gen_config,
            )
            text = getattr(response, "text", None)
            if not text or not text.strip():
                raise AIServiceError(
                    detail="Google Gemini returned an empty response. Please try again.",
                    status_code=502,
                    error_code="AI_EMPTY_RESPONSE",
                )
            return text
        except AIServiceError:
            raise
        except Exception as exc:
            last_exc = exc
            err_lower = str(exc).lower()
            is_model_not_found = "404" in err_lower or "not found" in err_lower or "is not supported" in err_lower
            logger.warning(f"Gemini call failed on model '{model_name}': {type(exc).__name__}")
            if is_model_not_found and idx < len(candidate_models) - 1:
                continue
            raise _translate_provider_error(exc)

    raise _translate_provider_error(last_exc or RuntimeError("Unknown Gemini error"))


def _parse_json_response(raw_text: str) -> Dict[str, Any]:
    cleaned = clean_json_text(raw_text)
    try:
        parsed = json.loads(cleaned)
        if not isinstance(parsed, dict):
            raise ValueError("Expected JSON object at root")
        return parsed
    except Exception as exc:
        logger.warning(f"Failed to parse Gemini JSON output: {exc}")
        raise AIServiceError(
            detail="AI returned an improperly formatted response. Please retry your request.",
            status_code=502,
            error_code="AI_INVALID_JSON",
        )


def _clamp_int(val: Any, low: int = 0, high: int = 100, default: int = 70) -> int:
    try:
        return max(low, min(high, int(round(float(val)))))
    except (TypeError, ValueError):
        return default


def _str_list(val: Any) -> List[str]:
    if not isinstance(val, list):
        return []
    return [str(item).strip() for item in val if str(item).strip()]


# ----------------- 1. RESUME ANALYSIS -----------------
def analyze_resume_ai(extracted_text: str, detected_skills: List[str]) -> Dict[str, Any]:
    prompt = f"""
You are an expert HR Executive and ATS (Applicant Tracking System) Specialist.
Analyze the following candidate resume text carefully and base every score, skill, strength, gap, and suggestion strictly on the resume content below.
Detected keyword hints: {detected_skills}

Resume Text:
\"\"\"
{extracted_text[:6000]}
\"\"\"

Return strictly valid JSON with this exact schema:
{{
  "career_fit_score": <integer 0-100>,
  "ats_score": <integer 0-100>,
  "extracted_skills": [<string list of technical and soft skills found in the resume>],
  "strengths": [<string list of 3-5 specific strengths evidenced in this resume>],
  "weaknesses": [<string list of 2-4 concrete gaps or ATS/formatting improvements needed>],
  "suggestions": [<string list of 3-5 actionable bullet rewrites or improvements tailored to this candidate>],
  "experience_summary": "<concise factual summary of candidate's work experience>",
  "projects_summary": "<concise factual summary of candidate's projects or achievements>",
  "recommended_roles": [<string list of 3-4 suitable roles based on this resume>]
}}
"""
    raw_resp = call_gemini(prompt, expect_json=True, temperature=0.3)
    data = _parse_json_response(raw_resp)

    skills = list(dict.fromkeys(_str_list(data.get("extracted_skills")) + detected_skills))
    return {
        "career_fit_score": _clamp_int(data.get("career_fit_score"), 0, 100, 70),
        "ats_score": _clamp_int(data.get("ats_score"), 0, 100, 70),
        "extracted_skills": skills,
        "strengths": _str_list(data.get("strengths")),
        "weaknesses": _str_list(data.get("weaknesses")),
        "suggestions": _str_list(data.get("suggestions")),
        "experience_summary": str(data.get("experience_summary") or "").strip(),
        "projects_summary": str(data.get("projects_summary") or "").strip(),
        "recommended_roles": _str_list(data.get("recommended_roles")),
        "is_demo_mode": False,
        "ai_status_message": f"Analyzed by {settings.GEMINI_MODEL}",
    }


# ----------------- 2. CAREER RECOMMENDATIONS -----------------
def generate_career_recommendations(profile_data: Dict[str, Any]) -> Dict[str, Any]:
    skills = profile_data.get("skills") or []
    education = profile_data.get("education") or "Not specified"
    current_role = profile_data.get("current_role") or "Not specified"
    experience_years = profile_data.get("experience_years", 0)
    interests = profile_data.get("interests") or []
    goals = profile_data.get("career_goals") or []
    target_role = profile_data.get("target_role") or ""
    resume_text = (profile_data.get("resume_text") or "")[:2000]

    prompt = f"""
You are an elite Tech Career Counselor and Workforce Strategist.
Based strictly on this candidate's profile and resume context, recommend 3 realistic, high-fit career paths and perform an honest skill gap analysis.

Candidate Profile:
- Education: {education}
- Current Role: {current_role}
- Years of Experience: {experience_years}
- Skills: {skills}
- Interests: {interests}
- Career Goals: {goals}
- Requested Target Role Focus: {target_role or "Open to best matches"}
- Resume Excerpt: {resume_text or "No resume uploaded yet"}

Return strictly a valid JSON object with this exact structure:
{{
  "top_recommendations": [
    {{
      "role_title": "<Role Title>",
      "match_percentage": <int 0-100>,
      "salary_range": "<realistic market compensation range>",
      "job_market_growth": "<realistic market demand trend>",
      "why_fit": [<2-4 specific reasons grounded in the candidate's actual skills/background>],
      "missing_skills": [<3-5 concrete missing skills the candidate needs to acquire>],
      "suitable_alternatives": [<2-3 adjacent job titles>],
      "key_responsibilities": [<3 key daily responsibilities>]
    }}
  ],
  "overall_skill_gap_summary": "<concise paragraph analyzing candidate's readiness and highest-leverage skill gaps>",
  "actionable_next_steps": [<3-4 concrete next actions>]
}}
"""
    raw_resp = call_gemini(prompt, expect_json=True, temperature=0.4)
    data = _parse_json_response(raw_resp)

    raw_recs = data.get("top_recommendations")
    if not isinstance(raw_recs, list) or len(raw_recs) == 0:
        raise AIServiceError(
            detail="AI returned no career recommendations. Please refine your profile or target role and retry.",
            status_code=502,
            error_code="AI_INVALID_JSON",
        )

    recommendations = []
    for item in raw_recs[:5]:
        if not isinstance(item, dict):
            continue
        recommendations.append(
            {
                "role_title": str(item.get("role_title") or "Software Engineer").strip(),
                "match_percentage": _clamp_int(item.get("match_percentage"), 0, 100, 75),
                "salary_range": str(item.get("salary_range") or "Market Competitive").strip(),
                "job_market_growth": str(item.get("job_market_growth") or "Steady Growth").strip(),
                "why_fit": _str_list(item.get("why_fit")),
                "missing_skills": _str_list(item.get("missing_skills")),
                "suitable_alternatives": _str_list(item.get("suitable_alternatives")),
                "key_responsibilities": _str_list(item.get("key_responsibilities")),
            }
        )

    return {
        "top_recommendations": recommendations,
        "overall_skill_gap_summary": str(data.get("overall_skill_gap_summary") or "").strip(),
        "actionable_next_steps": _str_list(data.get("actionable_next_steps")),
        "is_demo_mode": False,
        "ai_status_message": f"Generated by {settings.GEMINI_MODEL}",
    }


# ----------------- 3. PERSONALIZED LEARNING ROADMAP -----------------
def generate_learning_roadmap(
    target_role: str,
    duration_weeks: int,
    current_level: str,
    user_skills: Optional[List[str]] = None,
    focus_areas: Optional[List[str]] = None,
) -> Dict[str, Any]:
    prompt = f"""
You are an elite Technical Curriculum Architect.
Generate a structured, week-by-week learning roadmap for a candidate aiming to become a "{target_role}".
Duration: {duration_weeks} weeks (generate all {duration_weeks} weeks).
Current level: {current_level}.
Existing skills: {user_skills or []}.
Priority focus areas: {focus_areas or []}.

Return strictly a valid JSON object with this exact structure:
{{
  "target_role": "{target_role}",
  "duration_weeks": {duration_weeks},
  "summary": "<2 sentence overview tailored to the candidate's level and goal>",
  "weeks_data": [
    {{
      "week_number": 1,
      "theme": "<Theme of the week>",
      "objectives": ["<objective 1>", "<objective 2>"],
      "tasks": [
        {{
          "id": "w1_t1",
          "title": "<Concrete task or concept to master>",
          "completed": false,
          "resource_type": "<Video | Documentation | Practice | Project>",
          "resource_url": "<real public official documentation URL such as https://docs.python.org or https://react.dev>"
        }}
      ],
      "mini_project": "<Practical hands-on deliverable for this week>"
    }}
  ]
}}
"""
    raw_resp = call_gemini(prompt, expect_json=True, temperature=0.4)
    data = _parse_json_response(raw_resp)

    raw_weeks = data.get("weeks_data")
    if not isinstance(raw_weeks, list) or len(raw_weeks) == 0:
        raise AIServiceError(
            detail="AI failed to generate weekly roadmap modules. Please retry.",
            status_code=502,
            error_code="AI_INVALID_JSON",
        )

    normalized_weeks = []
    for idx, week in enumerate(raw_weeks):
        if not isinstance(week, dict):
            continue
        w_num = _clamp_int(week.get("week_number"), 1, 52, idx + 1)
        tasks = []
        raw_tasks = week.get("tasks") if isinstance(week.get("tasks"), list) else []
        for t_idx, task in enumerate(raw_tasks):
            if not isinstance(task, dict):
                continue
            tasks.append(
                {
                    "id": str(task.get("id") or f"w{w_num}_t{t_idx + 1}"),
                    "title": str(task.get("title") or f"Week {w_num} Study Task").strip(),
                    "completed": False,
                    "resource_type": str(task.get("resource_type") or "Documentation").strip(),
                    "resource_url": str(task.get("resource_url") or "").strip(),
                }
            )
        normalized_weeks.append(
            {
                "week_number": w_num,
                "theme": str(week.get("theme") or f"Week {w_num} Foundations").strip(),
                "objectives": _str_list(week.get("objectives")),
                "tasks": tasks,
                "mini_project": str(week.get("mini_project") or "").strip(),
            }
        )

    return {
        "target_role": str(data.get("target_role") or target_role).strip(),
        "duration_weeks": len(normalized_weeks),
        "summary": str(data.get("summary") or "").strip(),
        "weeks_data": normalized_weeks,
        "is_demo_mode": False,
        "ai_status_message": f"Generated by {settings.GEMINI_MODEL}",
    }


# ----------------- 4. MOCK INTERVIEW QUESTIONS -----------------
def generate_interview_questions(
    role_title: str,
    difficulty: str,
    count: int = 5,
    user_skills: Optional[List[str]] = None,
) -> Dict[str, Any]:
    prompt = f"""
You are an expert Technical Hiring Manager.
Generate {count} realistic, high-signal interview questions for a {difficulty} {role_title} candidate.
Candidate skills context: {user_skills or []}.
Include a balanced mix of Technical, Behavioral, and System Design questions appropriate for {difficulty} level.

Return strictly a valid JSON object with this exact structure:
{{
  "questions": [
    {{
      "id": 1,
      "category": "<Technical | System Design | Behavioral>",
      "question": "<The interview question>",
      "expected_key_points": [<2-4 key concepts a strong answer must cover>]
    }}
  ]
}}
"""
    raw_resp = call_gemini(prompt, expect_json=True, temperature=0.5)
    data = _parse_json_response(raw_resp)

    raw_questions = data.get("questions")
    if not isinstance(raw_questions, list) or len(raw_questions) == 0:
        raise AIServiceError(
            detail="AI failed to generate interview questions. Please retry.",
            status_code=502,
            error_code="AI_INVALID_JSON",
        )

    questions = []
    for idx, q in enumerate(raw_questions[:count]):
        if not isinstance(q, dict):
            continue
        questions.append(
            {
                "id": _clamp_int(q.get("id"), 1, 100, idx + 1),
                "category": str(q.get("category") or "Technical").strip(),
                "question": str(q.get("question") or "").strip(),
                "expected_key_points": _str_list(q.get("expected_key_points")),
            }
        )

    return {
        "questions": questions,
        "is_demo_mode": False,
        "ai_status_message": f"Generated by {settings.GEMINI_MODEL}",
    }


# ----------------- 5. MOCK INTERVIEW EVALUATION -----------------
def evaluate_interview_answer(
    role_title: str,
    question: str,
    user_answer: str,
    expected_key_points: List[str],
) -> Dict[str, Any]:
    prompt = f"""
You are an expert Technical Interviewer assessing a candidate for a {role_title} position.
Grade the candidate's answer strictly and fairly based on accuracy, depth, clarity, and coverage of expected key points.

Question: "{question}"
Expected Key Points: {expected_key_points}
Candidate's Answer:
\"\"\"
{user_answer[:4000]}
\"\"\"

Return strictly a valid JSON object:
{{
  "score": <integer 0-100>,
  "strengths": [<2-3 specific positive aspects evidenced in their answer>],
  "areas_for_improvement": [<2-3 actionable gaps or missing concepts>],
  "ideal_answer_outline": "<concise model answer demonstrating how a strong engineer would answer>",
  "feedback": "<2-3 sentence constructive appraisal and coaching tip>"
}}
"""
    raw_resp = call_gemini(prompt, expect_json=True, temperature=0.3)
    data = _parse_json_response(raw_resp)

    return {
        "score": _clamp_int(data.get("score"), 0, 100, 70),
        "strengths": _str_list(data.get("strengths")),
        "areas_for_improvement": _str_list(data.get("areas_for_improvement")),
        "ideal_answer_outline": str(data.get("ideal_answer_outline") or "").strip(),
        "feedback": str(data.get("feedback") or "").strip(),
        "is_demo_mode": False,
        "ai_status_message": f"Evaluated by {settings.GEMINI_MODEL}",
    }


# ----------------- 6. AI CAREER GUIDANCE COACH -----------------
def generate_career_guidance_reply(
    user_message: str,
    user_context: Dict[str, Any],
    recent_history: List[Dict[str, str]],
) -> str:
    history_lines = "\n".join(
        f"{m['role'].upper()}: {m['content'][:800]}" for m in recent_history[-8:]
    )
    prompt = f"""
You are CareerCopilot, a senior AI Career Coach and Technical Mentor.
Give clear, personalized, practical, and honest advice grounded in the user's actual background and question. Avoid generic fluff. Use concise markdown bullet points when helpful.

User Context:
- Name: {user_context.get('full_name', 'User')}
- Education: {user_context.get('education', 'Not specified')}
- Current Role: {user_context.get('current_role', 'Not specified')}
- Experience Years: {user_context.get('experience_years', 0)}
- Skills: {user_context.get('skills', [])}
- Interests: {user_context.get('interests', [])}
- Career Goals: {user_context.get('career_goals', [])}
- Active Roadmap Role: {user_context.get('roadmap_role', 'None')} ({user_context.get('roadmap_progress', 0)}% complete)
- Latest Resume ATS Score: {user_context.get('ats_score', 'No resume uploaded')}

Recent Conversation:
{history_lines or "No prior messages."}

Current User Question:
\"\"\"
{user_message[:3000]}
\"\"\"
"""
    return call_gemini(prompt, expect_json=False, temperature=0.5).strip()
