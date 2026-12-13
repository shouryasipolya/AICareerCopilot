import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from backend.app.config import settings
from backend.app.database import init_db, active_db_dialect, check_db_connection
from backend.app.routers import auth, profile, resume, career, roadmap, interview, jobs, dashboard, chat
from backend.app.services.ai_service import AIServiceError, get_ai_status, is_ai_live

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        init_db()
        logger.info("Database schemas verified.")
    except Exception as e:
        logger.error(f"Error initializing database: {e}")
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="AI Career Copilot API for Resume Analysis, Career Recommendations, Roadmaps, Career Coaching, and Mock Interviews.",
    lifespan=lifespan,
)


@app.exception_handler(AIServiceError)
async def ai_service_exception_handler(request: Request, exc: AIServiceError):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "detail": exc.detail,
            "error_code": exc.error_code,
            "ai_configured": is_ai_live(),
        },
    )


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include v1 routers
app.include_router(auth.router, prefix=settings.API_V1_PREFIX)
app.include_router(profile.router, prefix=settings.API_V1_PREFIX)
app.include_router(resume.router, prefix=settings.API_V1_PREFIX)
app.include_router(career.router, prefix=settings.API_V1_PREFIX)
app.include_router(roadmap.router, prefix=settings.API_V1_PREFIX)
app.include_router(interview.router, prefix=settings.API_V1_PREFIX)
app.include_router(jobs.router, prefix=settings.API_V1_PREFIX)
app.include_router(dashboard.router, prefix=settings.API_V1_PREFIX)
app.include_router(chat.router, prefix=settings.API_V1_PREFIX)

# Also expose direct /career endpoint
app.include_router(career.router)


@app.get("/")
def root():
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "docs_url": "/docs",
        "ai_live_mode": is_ai_live(),
        "ai_status": get_ai_status(),
        "database_dialect": active_db_dialect,
        "database_connected": check_db_connection(),
    }


@app.get("/health")
def health_check():
    db_ok = check_db_connection()
    ai_status = get_ai_status()
    return {
        "status": "healthy" if db_ok else "degraded",
        "database_dialect": active_db_dialect,
        "database_connected": db_ok,
        "ai_configured": ai_status["ai_configured"],
        "ai_provider": ai_status["provider"],
        "ai_model": ai_status["model"],
        "ai_status_message": ai_status["status_message"],
    }


@app.get(f"{settings.API_V1_PREFIX}/ai/status")
def ai_status_endpoint():
    return get_ai_status()
