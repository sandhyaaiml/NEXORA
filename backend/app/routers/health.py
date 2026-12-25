from datetime import datetime, timezone

from fastapi import APIRouter

from app.config import get_settings

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check() -> dict:
    """Return service health and non-sensitive configuration readiness flags."""
    settings = get_settings()
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.app_env,
        "phase": "phase-4-supabase-persistence",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "config": {
            "gemini_model": settings.gemini_model,
            "gemini_configured": settings.gemini_configured,
            "supabase_configured": settings.supabase_configured,
        },
    }
