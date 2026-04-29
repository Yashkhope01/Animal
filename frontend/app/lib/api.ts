// === frontend/app/lib/api.ts ===

import { getStoredToken } from "../context/AuthContext";

export interface ScanResult {
  emotion: string;
  confidence: number;
  recommendations: string[];
  imageUrl: string;
  timestamp: string;
  all_scores: Record<string, number>;
  mode?: "image" | "audio";
  model_used?: string;
}

export interface TimelinePoint {
  time_sec: number;
  emotion: string;
  confidence: number;
  all_scores: Record<string, number>;
}

const BASE_URL = "http://127.0.0.1:5000";

// ── Generic fetch with AbortController timeout ───────────────────────────────
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    if (err instanceof Error && err.name === "AbortError") {
      throw Object.assign(new Error(`Request timed out after ${timeoutMs / 1000}s.`), {
        code: "TIMEOUT",
      });
    }
    throw Object.assign(new Error("Network error — is the backend running on port 5000?"), {
      code: "NETWORK_ERROR",
    });
  }
}

// ── Image analysis ────────────────────────────────────────────────────────────
export async function analyzeImage(file: File): Promise<ScanResult> {
  const form = new FormData();
  form.append("image", file);

  const token = getStoredToken();
  const res = await fetchWithTimeout(`${BASE_URL}/api/analyze`, {
    method: "POST",
    body: form,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  }, 30_000);

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw Object.assign(new Error(data?.error ?? "Server error during image analysis."), {
      code: "SERVER_ERROR",
      status: res.status,
    });
  }

  return {
    emotion: data.emotion,
    confidence: data.confidence,
    recommendations: data.recommendations,
    all_scores: data.all_scores,
    imageUrl: URL.createObjectURL(file),
    timestamp: new Date().toISOString(),
    mode: "image",
  };
}

// ── Audio analysis ────────────────────────────────────────────────────────────
export async function analyzeAudio(blob: Blob, filename: string = "recording.webm"): Promise<ScanResult> {
  const form = new FormData();
  form.append("audio", blob, filename);

  const token = getStoredToken();
  const res = await fetchWithTimeout(`${BASE_URL}/api/analyze-audio`, {
    method: "POST",
    body: form,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  }, 30_000);

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw Object.assign(new Error(data?.error ?? "Server error during audio analysis."), {
      code: "SERVER_ERROR",
      status: res.status,
    });
  }

  return {
    emotion: data.emotion,
    confidence: data.confidence,
    recommendations: data.recommendations,
    all_scores: data.all_scores,
    imageUrl: "",
    timestamp: new Date().toISOString(),
    mode: "audio",
    model_used: data.model_used,
  };
}

// ── Video analysis (Timeline) ─────────────────────────────────────────────────
export async function analyzeVideo(file: File): Promise<{ success: boolean; timeline: TimelinePoint[]; error?: string }> {
  const form = new FormData();
  form.append("video", file);

  const token = getStoredToken();
  const res = await fetchWithTimeout(`${BASE_URL}/api/analyze-video`, {
    method: "POST",
    body: form,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  }, 120_000); // 2 minutes timeout for video processing

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw Object.assign(new Error(data?.error ?? "Server error during video analysis."), {
      code: "SERVER_ERROR",
      status: res.status,
    });
  }

  return data;
}

// ── Health check ──────────────────────────────────────────────────────────────
export async function checkHealth(): Promise<{ ok: boolean; imageModel: boolean; audioReady: boolean }> {
  try {
    const res = await fetchWithTimeout(`${BASE_URL}/api/health`, {}, 3_000);
    const data = await res.json();
    return {
      ok: res.ok && data.status === "ok",
      imageModel: !!data.image_model_loaded,
      audioReady: !!data.audio_classifier_ready,
    };
  } catch {
    return { ok: false, imageModel: false, audioReady: false };
  }
}
