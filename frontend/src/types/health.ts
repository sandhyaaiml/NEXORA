export interface HealthConfigStatus {
  gemini_model: string;
  gemini_configured: boolean;
  supabase_configured: boolean;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
  phase: string;
  timestamp: string;
  config: HealthConfigStatus;
}
