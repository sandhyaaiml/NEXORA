"""Domain-specific exception types for BriefReady backend services."""


class BriefReadyError(Exception):
    """Base exception for expected application errors."""


class GeminiConfigurationError(BriefReadyError):
    """Raised when Gemini API settings are missing or invalid."""


class GeminiExtractionError(BriefReadyError):
    """Raised when Gemini extraction fails or returns unusable output."""


class SupabaseConfigurationError(BriefReadyError):
    """Raised when Supabase settings are missing or invalid."""


class SupabasePersistenceError(BriefReadyError):
    """Raised when a Supabase database operation fails."""


class BriefNotFoundError(BriefReadyError):
    """Raised when a requested project brief does not exist."""
