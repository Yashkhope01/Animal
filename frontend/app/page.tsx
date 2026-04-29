// === frontend/app/page.tsx ===
"use client";

import { useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import { useAuth } from "./context/AuthContext";
import { useProfiles } from "./context/ProfilesContext";
import AuthModal from "./components/AuthModal";
import ProfilePicker from "./components/ProfilePicker";
import { Spotlight } from "../components/ui/spotlight";

import dynamic from "next/dynamic";
import Header from "./components/Header";
import ModePicker from "./components/ModePicker";
import { addToHistory } from "./components/RecentScans";
import { ErrorBoundary, ApiErrorCard } from "./components/ErrorBoundary";
import { analyzeImage, analyzeAudio, type ScanResult } from "./lib/api";

const UploadZone = dynamic(() => import("./components/UploadZone"), { ssr: false });
const AudioZone = dynamic(() => import("./components/AudioZone"), { ssr: false });
const MonitorZone = dynamic(() => import("./components/MonitorZone"), { ssr: false });
const ScanningTerminal = dynamic(() => import("./components/ScanningTerminal"), { ssr: false });
const ResultsDashboard = dynamic(() => import("./components/ResultsDashboard"), { ssr: false });
const RecentScans = dynamic(() => import("./components/RecentScans"), { ssr: false });
const VetSection = dynamic(() => import("./components/VetSection"));
const PetProfile = dynamic(() => import("./components/PetProfile"));
const ScanStats = dynamic(() => import("./components/ScanStats"));
const FAQSection = dynamic(() => import("./components/FAQSection"));

type AppState = "pick" | "idle" | "scanning" | "results" | "error";

interface ApiError { code: string; message: string }

const SCAN_DISPLAY_DELAY_MS = 3400;

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

export default function Home() {
  const { user, isLoading } = useAuth();
  const { activeProfile }   = useProfiles();
  const [appState, setAppState] = useState<AppState>("pick");
  const [mode, setMode] = useState<"image" | "audio" | "monitor" | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [apiError, setApiError] = useState<ApiError | null>(null);
  const [pendingPayload, setPendingPayload] = useState<{ blob: Blob; filename: string } | null>(null);

  // ── Mode selection ──────────────────────────────────────────────────────────
  const handleModeSelect = useCallback((m: "image" | "audio" | "monitor") => {
    setMode(m);
    setAppState("idle");
  }, []);

  // ── Analyze image ───────────────────────────────────────────────────────────
  const handleAnalyzeImage = useCallback(async (file: File) => {
    setApiError(null);
    setResult(null);
    setPendingPayload({ blob: file, filename: file.name });
    setAppState("scanning");

    const [res] = await Promise.allSettled([
      analyzeImage(file),
      new Promise<void>((r) => setTimeout(r, SCAN_DISPLAY_DELAY_MS)),
    ]);

    if (res.status === "rejected") {
      const err = res.reason as { code?: string; message?: string };
      setApiError({ code: err.code ?? "SERVER_ERROR", message: err.message ?? "Unknown error." });
      setAppState("error");
      return;
    }

    setResult(res.value);
    setAppState("results");

    try {
      const dataUrl = await fileToDataUrl(file);
      addToHistory({
        timestamp:       res.value.timestamp,
        emotion:         res.value.emotion,
        confidence:      res.value.confidence,
        imageDataUrl:    dataUrl,
        mode:            "image",
        petId:           activeProfile?.id,
        petName:         activeProfile?.name,
        petPhotoDataUrl: activeProfile?.photoDataUrl,
      });
    } catch { /* non-critical */ }
  }, [activeProfile?.id, activeProfile?.name, activeProfile?.photoDataUrl]);

  // ── Analyze audio ───────────────────────────────────────────────────────────
  const handleAnalyzeAudio = useCallback(async (blob: Blob, filename: string) => {
    setApiError(null);
    setResult(null);
    setPendingPayload({ blob, filename });
    setAppState("scanning");

    const [res] = await Promise.allSettled([
      analyzeAudio(blob, filename),
      new Promise<void>((r) => setTimeout(r, SCAN_DISPLAY_DELAY_MS)),
    ]);

    if (res.status === "rejected") {
      const err = res.reason as { code?: string; message?: string };
      setApiError({ code: err.code ?? "SERVER_ERROR", message: err.message ?? "Unknown error." });
      setAppState("error");
      return;
    }

    setResult(res.value);
    setAppState("results");

    // Store audio scan in history
    try {
      addToHistory({
        timestamp:       res.value.timestamp,
        emotion:         res.value.emotion,
        confidence:      res.value.confidence,
        imageDataUrl:    "",
        mode:            "audio",
        petId:           activeProfile?.id,
        petName:         activeProfile?.name,
        petPhotoDataUrl: activeProfile?.photoDataUrl,
      });
    } catch { /* non-critical */ }
  }, [activeProfile?.id, activeProfile?.name, activeProfile?.photoDataUrl]);

  // ── Reset to full start ─────────────────────────────────────────────────────
  const handleReset = useCallback(() => {
    setAppState("pick");
    setMode(null);
    setResult(null);
    setApiError(null);
    setPendingPayload(null);
  }, []);

  // ── Back to mode picker from idle ───────────────────────────────────────────
  const handleBackToPicker = useCallback(() => {
    setAppState("pick");
    setMode(null);
    setApiError(null);
  }, []);

  // ── Retry ───────────────────────────────────────────────────────────────────
  const handleRetry = useCallback(() => {
    if (!pendingPayload) { handleReset(); return; }
    if (mode === "image") handleAnalyzeImage(pendingPayload.blob as File);
    else handleAnalyzeAudio(pendingPayload.blob, pendingPayload.filename);
  }, [pendingPayload, mode, handleAnalyzeImage, handleAnalyzeAudio, handleReset]);

  return (
    <ErrorBoundary>
      {/* Show auth modal when not logged in */}
      {!isLoading && !user && <AuthModal />}

      <Header />
      <div style={{ position: "fixed", inset: 0, zIndex: -1, pointerEvents: "none" }}>
        <Spotlight className="-top-40 left-0 md:-top-20 md:left-60" fill="var(--purple)" />
      </div>
      <main
        style={{ maxWidth: 900, margin: "0 auto", padding: "3rem 1.5rem 5rem", display: "flex", flexDirection: "column", gap: "3rem" }}
      >
        {/* Hero */}
        <section id="hero" style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: "clamp(2.4rem,6vw,4rem)", fontWeight: 800, color: "var(--text)", lineHeight: 1.1, marginBottom: "1rem", letterSpacing: "-0.03em" }}>
            Know What Your <span style={{ color: "var(--accent)" }}>Pet Feels</span>
          </h1>
          <p style={{ color: "var(--text-muted)", maxWidth: 560, margin: "0 auto", fontSize: "0.9rem", lineHeight: 1.65 }}>
            Upload a <strong style={{ color: "var(--text)" }}>photo</strong> or play a{" "}
            <strong style={{ color: "#a855f7" }}>sound clip</strong>, or start a <strong style={{ color: "#3b82f6" }}>live monitor</strong> — our MobileNetV2 image model
            and librosa audio classifier detect whether your pet is{" "}
            <span style={{ color: "#00ff88" }}>Happy</span>,{" "}
            <span style={{ color: "#a855f7" }}>Relaxed</span>,{" "}
            <span style={{ color: "#3b82f6" }}>Sad</span>, or{" "}
            <span style={{ color: "#ff3b3b" }}>Angry</span>.
          </p>
        </section>

        {/* Scanner card */}
        <section id="scanner-section" className="modern-card" style={{ padding: "2.5rem" }}>
          {/* Back button when in idle/error (not results/scanning) */}
          <AnimatePresence>
            {(appState === "idle" || appState === "error") && mode && (
              <motion.button
                key="back"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={handleBackToPicker}
                style={{
                  display: "flex", alignItems: "center", gap: "0.35rem",
                  background: "transparent", border: "none",
                  color: "var(--text-muted)", fontSize: "0.85rem", fontWeight: 500,
                  cursor: "pointer", marginBottom: "1.25rem",
                }}
              >
                <ChevronLeft size={16} /> Change Mode
              </motion.button>
            )}
          </AnimatePresence>

          {appState !== "pick" && (
            <p style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--text)", marginBottom: "1.25rem" }}>
              {mode === "audio" ? "Audio" : mode === "monitor" ? "Monitor" : "Image"} Analysis
            </p>
          )}

          {/* Profile picker — shown when in idle or pick mode */}
          {(appState === "pick" || appState === "idle") && <ProfilePicker />}

          <AnimatePresence mode="wait">
            {appState === "pick" && (
              <motion.div key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <ModePicker onSelect={handleModeSelect} />
              </motion.div>
            )}

            {appState === "idle" && mode === "image" && (
              <motion.div key="upload-image" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <UploadZone onAnalyze={handleAnalyzeImage} disabled={false} />
              </motion.div>
            )}

            {appState === "idle" && mode === "audio" && (
              <motion.div key="upload-audio" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AudioZone onAnalyze={handleAnalyzeAudio} disabled={false} />
              </motion.div>
            )}

            {appState === "idle" && mode === "monitor" && (
              <motion.div key="monitor-zone" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <MonitorZone />
              </motion.div>
            )}

            {appState === "scanning" && <ScanningTerminal key="terminal" />}

            {appState === "results" && result && (
              <ResultsDashboard key="results" result={result} onReset={handleReset} />
            )}

            {appState === "error" && apiError && (
              <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <ApiErrorCard code={apiError.code} message={apiError.message} onRetry={pendingPayload ? handleRetry : undefined} />
                <button
                  id="back-to-upload"
                  onClick={handleBackToPicker}
                  style={{
                    marginTop: "1rem", background: "var(--surface)", borderRadius: "20px",
                    border: "1px solid var(--border)", color: "var(--text)",
                    padding: "0.5rem 1.5rem", fontSize: "0.85rem", fontWeight: 500,
                    cursor: "pointer", boxShadow: "var(--shadow-sm)"
                  }}
                >
                  ← Back to Mode Selection
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <RecentScans />
        <ScanStats />
        <PetProfile />
        <FAQSection />
        <VetSection />
      </main>
    </ErrorBoundary>
  );
}
