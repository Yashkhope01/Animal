// === frontend/app/components/RecentScans.tsx ===
"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Trash2, Mic, ImageIcon } from "lucide-react";
import BorderGlow from "./BorderGlow";

const STORAGE_KEY = "pet_scan_history";
const MAX_HISTORY = 10;

const EMOTION_COLORS: Record<string, string> = {
  Happy: "#00ff88",
  Sad: "#3b82f6",
  Angry: "#ff3b3b",
  Relaxed: "#a855f7",
};

const EMOTION_EMOJI: Record<string, string> = {
  Happy: "😄",
  Sad: "😢",
  Angry: "😠",
  Relaxed: "😌",
};

export interface HistoryItem {
  id: string;
  timestamp: string;
  emotion: string;
  confidence: number;
  imageDataUrl: string;
  mode?: "image" | "audio";
  petId?: string;
  petName?: string;
  petPhotoDataUrl?: string;
}

function timeAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function addToHistory(item: Omit<HistoryItem, "id">) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const existing: HistoryItem[] = raw ? JSON.parse(raw) : [];
    const newEntry: HistoryItem = { ...item, id: crypto.randomUUID() };
    const updated = [newEntry, ...existing].slice(0, MAX_HISTORY);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    // Trigger same-tab update
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY, newValue: JSON.stringify(updated) }));
  } catch {
    // Storage quota exceeded — skip silently
  }
}

export default function RecentScans() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const load = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        setHistory(raw ? JSON.parse(raw) : []);
      } catch { /* noop */ }
    };
    load();
    setHydrated(true);

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        try { setHistory(e.newValue ? JSON.parse(e.newValue) : []); } catch { /* noop */ }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const removeItem = (id: string) => {
    const updated = history.filter((h) => h.id !== id);
    setHistory(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const clearAll = () => {
    setHistory([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  if (!hydrated || history.length === 0) return null;

  return (
    <section id="recent-scans">
      <div style={{ marginBottom: "1.25rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em" }}>
          Recent Scans
        </span>
        <button
          id="clear-all-scans"
          onClick={clearAll}
          style={{
            display: "flex", alignItems: "center", gap: "0.4rem",
            background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "20px",
            color: "var(--text)", padding: "0.4rem 0.8rem",
            fontSize: "0.75rem", fontWeight: 500, cursor: "pointer", boxShadow: "var(--shadow-sm)"
          }}
        >
          <Trash2 size={14} /> Clear All
        </button>
      </div>

      <div style={{ display: "flex", gap: "1rem", overflowX: "auto", paddingBottom: "0.75rem" }}>
        <AnimatePresence>
          {history.map((item) => {
            const color   = EMOTION_COLORS[item.emotion] ?? "var(--accent)";
            const isAudio = item.mode === "audio";
            const title   = item.petName ? `${item.petName}'s scan` : (isAudio ? "Sound scan" : "Photo scan");

            return (
              <BorderGlow
                key={item.id}
                borderRadius={16}
                glowRadius={20}
                animated={true}
                className="shrink-0 w-[172px]"
              >
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.88 }}
                  transition={{ duration: 0.22 }}
                  className="modern-card h-full w-full"
                  style={{
                    display: "flex", flexDirection: "column",
                    position: "relative", overflow: "hidden",
                  }}
                >
                {/* Thumbnail area */}
                <div style={{ position: "relative", height: 110, background: "var(--bg)", overflow: "hidden" }}>
                  {/* Scan image */}
                  {item.imageDataUrl && !isAudio ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.imageDataUrl} alt={item.emotion} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  ) : (
                    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.3rem" }}>
                      <span style={{ fontSize: "2rem" }}>{EMOTION_EMOJI[item.emotion] ?? "🐾"}</span>
                      <div style={{ color: isAudio ? "#a855f7" : "var(--text-muted)", display: "flex" }}>
                        {isAudio ? <Mic size={12} /> : <ImageIcon size={12} />}
                      </div>
                    </div>
                  )}

                  {/* Pet avatar badge (bottom-left) */}
                  {item.petPhotoDataUrl && (
                    <div style={{ position: "absolute", bottom: 6, left: 6, width: 26, height: 26, borderRadius: "50%", overflow: "hidden", border: "2px solid var(--surface)" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.petPhotoDataUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                  )}

                  {/* Mode badge (top-left) */}
                  <div style={{ position: "absolute", top: 8, left: 8, background: "var(--glass-bg)", backdropFilter: "blur(4px)", padding: "0.2rem 0.4rem", borderRadius: "12px", display: "flex", alignItems: "center", gap: "0.25rem", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
                    {isAudio ? <Mic size={12} color="var(--purple)" /> : <ImageIcon size={12} color="var(--accent)" />}
                  </div>

                  {/* Delete button */}
                  <button
                    id={`delete-scan-${item.id}`}
                    onClick={() => removeItem(item.id)}
                    style={{
                      position: "absolute", top: 8, right: 8,
                      background: "var(--glass-bg)", backdropFilter: "blur(4px)", border: "none", borderRadius: "50%",
                      width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center",
                      color: "var(--red)", cursor: "pointer", boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
                    }}
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* Info */}
                <div style={{ padding: "0.75rem" }}>
                  {/* Pet name title */}
                  <p style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text)", marginBottom: "0.2rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {title}
                  </p>
                  <p style={{ fontSize: "0.9rem", fontWeight: 700, color }}>
                    {item.emotion}
                  </p>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.2rem", fontWeight: 500 }}>
                    {Math.round(item.confidence * 100)}% · {timeAgo(item.timestamp)}
                  </p>
                </div>
              </motion.div>
            </BorderGlow>
            );
          })}
        </AnimatePresence>
      </div>
    </section>
  );
}
