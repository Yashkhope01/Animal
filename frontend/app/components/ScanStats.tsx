// === frontend/app/components/ScanStats.tsx ===
"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BarChart2, TrendingUp, Zap } from "lucide-react";
import type { HistoryItem } from "./RecentScans";

const STORAGE_KEY = "pet_scan_history";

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

export default function ScanStats() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setHistory(JSON.parse(raw));
    } catch { /* noop */ }
    setHydrated(true);

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        try { setHistory(e.newValue ? JSON.parse(e.newValue) : []); } catch { /* noop */ }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  if (!hydrated || history.length === 0) return null;

  // Compute stats
  const total = history.length;
  const avgConfidence = history.reduce((s, h) => s + h.confidence, 0) / total;

  const emotionCount: Record<string, number> = {};
  for (const h of history) {
    emotionCount[h.emotion] = (emotionCount[h.emotion] ?? 0) + 1;
  }

  // Per-pet breakdown
  const petCount: Record<string, { name: string; count: number; photo?: string }> = {};
  for (const h of history) {
    const key = h.petId ?? "__none__";
    if (!petCount[key]) petCount[key] = { name: h.petName ?? "Untagged", count: 0, photo: h.petPhotoDataUrl };
    petCount[key].count++;
  }
  const petEntries = Object.entries(petCount).sort(([, a], [, b]) => b.count - a.count);

  const dominant = Object.entries(emotionCount).sort(([, a], [, b]) => b - a)[0];

  const statCards = [
    {
      id: "total-scans",
      icon: <Zap size={16} />,
      label: "Total Scans",
      value: total,
      color: "var(--accent)",
    },
    {
      id: "avg-confidence",
      icon: <TrendingUp size={16} />,
      label: "Avg Confidence",
      value: `${Math.round(avgConfidence * 100)}%`,
      color: "#f59e0b",
    },
    {
      id: "dominant-emotion",
      icon: <BarChart2 size={16} />,
      label: "Most Detected",
      value: `${EMOTION_EMOJI[dominant[0]] ?? ""} ${dominant[0]}`,
      color: EMOTION_COLORS[dominant[0]] ?? "var(--accent)",
    },
  ];

  const allEmotions = ["Happy", "Relaxed", "Sad", "Angry"];

  return (
    <section id="scan-stats">
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem" }}>
        <BarChart2 size={16} color="var(--accent)" />
        <span style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em" }}>
          Scan Statistics
        </span>
        <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", fontWeight: 500, marginLeft: "auto" }}>
          Based on your last {total} scan{total !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.75rem", marginBottom: "1.25rem" }}>
        {statCards.map((card, i) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
              className="modern-card"
              style={{
                padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.5rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: card.color }}>
                {card.icon}
                <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontWeight: 600 }}>
                  {card.label}
                </span>
              </div>
              <span style={{ fontSize: "1.8rem", fontWeight: 800, color: card.color, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
              {card.value}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Emotion distribution bars */}
      <div className="modern-card" style={{ padding: "1.25rem", marginBottom: "1rem" }}>
        <p style={{ fontSize: "0.9rem", color: "var(--text)", fontWeight: 600, marginBottom: "1rem" }}>
          Emotion Distribution
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
          {allEmotions.map((emotion) => {
            const count = emotionCount[emotion] ?? 0;
            const pct = total > 0 ? (count / total) * 100 : 0;
            const color = EMOTION_COLORS[emotion] ?? "var(--accent)";
            return (
              <div key={emotion}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "0.35rem", fontWeight: 500 }}>
                  <span style={{ color: color }}>{EMOTION_EMOJI[emotion]} {emotion}</span>
                  <span style={{ color: "var(--text-muted)" }}>{count} scan{count !== 1 ? "s" : ""} ({Math.round(pct)}%)</span>
                </div>
                <div style={{ height: 6, background: "var(--border)", borderRadius: "3px", overflow: "hidden" }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                    style={{ height: "100%", background: color, borderRadius: "3px" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-pet breakdown */}
      {petEntries.some(([k]) => k !== "__none__") && (
        <div className="modern-card" style={{ padding: "1.25rem" }}>
          <p style={{ fontSize: "0.9rem", color: "var(--text)", fontWeight: 600, marginBottom: "1rem" }}>
            Scans by Pet
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            {petEntries.map(([key, info]) => {
              const pct = (info.count / total) * 100;
              return (
                <div key={key} style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", overflow: "hidden", flexShrink: 0, background: "var(--bg)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem" }}>
                    {info.photo
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={info.photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      : "🐾"
                    }
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "0.35rem", fontWeight: 500 }}>
                      <span style={{ color: "var(--text)" }}>{info.name}</span>
                      <span style={{ color: "var(--text-muted)" }}>{info.count} scan{info.count !== 1 ? "s" : ""}</span>
                    </div>
                    <div style={{ height: 6, background: "var(--border)", borderRadius: "3px", overflow: "hidden" }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.7, ease: "easeOut" }}
                        style={{ height: "100%", background: "var(--accent)", borderRadius: "3px" }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
