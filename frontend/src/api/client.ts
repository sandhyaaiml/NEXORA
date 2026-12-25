import type { GenerateBriefRequest, GenerateBriefResponse } from "../types/brief";
import type { HealthResponse } from "../types/health";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

async function parseErrorDetail(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      detail?: string | Array<{ msg?: string; loc?: Array<string | number> }>;
    };
    if (typeof body.detail === "string" && body.detail.trim()) {
      return body.detail;
    }
    if (Array.isArray(body.detail) && body.detail.length > 0) {
      return body.detail
        .map((item) => item.msg || "Validation error")
        .join(" · ");
    }
  } catch {
    // Fall back to HTTP status text below
  }
  return `Request failed with status ${response.status} ${response.statusText}`.trim();
}

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/api/health`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new ApiError(response.status, await parseErrorDetail(response));
  }

  return (await response.json()) as HealthResponse;
}

export async function generateBrief(
  payload: GenerateBriefRequest,
  signal?: AbortSignal,
): Promise<GenerateBriefResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/briefs/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    throw new ApiError(
      0,
      `Could not reach the BriefReady API at ${API_BASE_URL}. Confirm the FastAPI server is running.`,
    );
  }

  if (!response.ok) {
    throw new ApiError(response.status, await parseErrorDetail(response));
  }

  return (await response.json()) as GenerateBriefResponse;
}

export { API_BASE_URL };
