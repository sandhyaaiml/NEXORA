from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or backend/.env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Application metadata
    app_name: str = "BriefReady API"
    app_version: str = "0.1.0"
    app_env: str = "development"

    # CORS configuration (comma-separated origins)
    frontend_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Gemini API (official google-genai SDK — used in Phase 2+)
    gemini_api_key: str = Field(default="", repr=False)
    gemini_model: str = "gemini-3.5-flash-lite"

    # Supabase (server-side only — used in Phase 3+)
    supabase_url: str = ""
    supabase_service_role_key: str = Field(default="", repr=False)

    @property
    def cors_origins(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.frontend_origins.split(",")
            if origin.strip()
        ]

    @property
    def gemini_configured(self) -> bool:
        return bool(self.gemini_api_key.strip())

    @property
    def supabase_configured(self) -> bool:
        return bool(
            self.supabase_url.strip() and self.supabase_service_role_key.strip()
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
