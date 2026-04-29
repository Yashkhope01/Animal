// === frontend/app/components/ResultsDashboard.tsx ===
"use client";

import { motion } from "framer-motion";
import { Heart, Wind, Moon, RotateCcw, Mic, ImageIcon } from "lucide-react";
import type { ScanResult } from "../lib/api";
import MoodSuggestions from "./MoodSuggestions";
import FoodRecommendations from "./FoodRecommendations";

const EMOTION_COLORS: Record<string, string> = {
  Happy: "#00ff88",
  Sad: "#3b82f6",
  Angry: "#ff3b3b",
  Relaxed: "#a855f7",
};

const REC_ICONS = [
  <Heart key="heart" size={16} />,
  <Wind key="wind" size={16} />,
  <Moon key="moon" size={16} />,
];

interface Props {
  result: ScanResult;
  onReset: () => void;
}

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.12, duration: 0.35 } }),
};

export default function ResultsDashboard({ result, onReset }: Props) {
  const emotionColor = EMOTION_COLORS[result.emotion] ?? "var(--accent)";
  const pct = Math.round(result.confidence * 100);
  const orderedScores = Object.entries(result.all_scores).sort(([, a], [, b]) => b - a);
  const isAudio = result.mode === "audio";

  return (
    <motion.div
      id="results-dashboard"
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Mode badge */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem" }}>
        <span
          style={{
            display: "inline-flex", alignItems: "center", gap: "0.4rem",
            fontSize: "0.8rem", fontWeight: 600,
            padding: "0.3rem 0.8rem", borderRadius: "var(--radius-sm)",
            background: isAudio ? "var(--purple-dim)" : "var(--blue-dim)",
            color: isAudio ? "var(--purple)" : "var(--accent)",
          }}
        >
          {isAudio ? <Mic size={14} /> : <ImageIcon size={14} />}
          {isAudio ? "Sound Analysis" : "Image Analysis"}
        </span>
        {result.model_used === "feature_analysis" && (
          <span style={{ fontSize: "0.67rem", color: "var(--text-muted)", letterSpacing: "0.06em" }}>
            · feature-based (train model for higher accuracy)
          </span>
        )}
      </div>

      {/* 2-col grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem", alignItems: "start" }}>
        {/* Left: image or audio waveform placeholder */}
        <div style={{ position: "relative" }}>
          {isAudio ? (
            <div
              style={{
                width: "100%", aspectRatio: "4/3", background: "var(--surface)",
                border: "1px solid var(--border)", borderRadius: "var(--radius)",
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", gap: "0.75rem",
              }}
            >
              <Mic size={48} color="var(--purple)" strokeWidth={1.2} />
              <span style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--purple)" }}>
                Audio Scan
              </span>
              {/* Static waveform bars */}
              <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 40 }}>
                {Array.from({ length: 28 }).map((_, i) => {
                  const h = 4 + Math.abs(Math.sin(i * 0.7 + 1)) * 36;
                  const opacity = 0.35 + 0.65 * (h / 40);
                  return (
                    <div
                      key={i}
                      style={{ width: 3, height: h, background: `rgba(168,85,247,${opacity})` }}
                    />
                  );
                })}
              </div>
            </div>
          ) : (
            result.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={result.imageUrl} alt="Analyzed pet"
                style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", display: "block", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}
              />
            )
          )}

          {/* Emotion badge overlay */}
          <div
            style={{
              position: "absolute", bottom: 12, left: 12,
              background: emotionColor, color: "#fff",
              padding: "0.4rem 1rem", fontWeight: 700, borderRadius: "20px",
              fontSize: "0.85rem", boxShadow: "0 4px 12px rgba(0,0,0,0.15)"
            }}
          >
            {result.emotion}
          </div>
        </div>

        {/* Right: analysis */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", fontWeight: 500, marginBottom: "0.3rem" }}>
              Detected Emotion
            </p>
            <span style={{ fontSize: "3rem", fontWeight: 800, color: emotionColor, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
              {result.emotion}
            </span>

            {/* Confidence bar */}
            <div style={{ marginTop: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "0.4rem", fontWeight: 500 }}>
                <span>Confidence</span>
                <span style={{ color: emotionColor, fontWeight: 700 }}>{pct}%</span>
              </div>
              <div style={{ height: 8, background: "var(--border)", overflow: "hidden", borderRadius: "4px" }}>
                <motion.div
                  initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  style={{ height: "100%", background: emotionColor, borderRadius: "4px" }}
                />
              </div>
            </div>
          </div>

          {/* Breakdown */}
          <div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", fontWeight: 600, marginBottom: "0.75rem" }}>
              All Emotion Scores
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              {orderedScores.map(([label, score]) => {
                const barColor = EMOTION_COLORS[label] ?? "var(--accent)";
                const barPct = Math.round(score * 100);
                return (
                  <div key={label}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", marginBottom: "0.2rem", color: "var(--text-muted)", fontWeight: 500 }}>
                      <span>{label}</span>
                      <span style={{ color: barColor, fontWeight: 600 }}>{barPct}%</span>
                    </div>
                    <div style={{ height: 6, background: "var(--border)", borderRadius: "3px", overflow: "hidden" }}>
                      <motion.div
                        initial={{ width: 0 }} animate={{ width: `${barPct}%` }}
                        transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 }}
                        style={{ height: "100%", background: barColor, borderRadius: "3px" }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <p style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
            Scanned at {new Date(result.timestamp).toLocaleTimeString()}
          </p>
        </div>
      </div>

      {/* Recommendation cards */}
      <div style={{ marginTop: "2.5rem" }}>
        <p style={{ color: "var(--text)", fontSize: "1.1rem", fontWeight: 600, marginBottom: "1rem" }}>
          Care Recommendations
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
          {result.recommendations.map((rec, i) => (
            <motion.div
              key={i} custom={i} variants={cardVariants} initial="hidden" animate="visible"
              className="modern-card"
              style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.8rem" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <span style={{ width: 32, height: 32, background: "var(--accent-dim)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--accent)", flexShrink: 0 }}>
                  {REC_ICONS[i]}
                </span>
                <span style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--accent)" }}>
                  {i + 1}
                </span>
              </div>
              <p style={{ fontSize: "0.82rem", color: "var(--text)", lineHeight: 1.55 }}>{rec}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Mood Suggestions */}
      <MoodSuggestions emotion={result.emotion} />

      {/* Pet Food Recommendations */}
      <FoodRecommendations emotion={result.emotion} />

      {/* Scan again */}
      <div style={{ marginTop: "2rem", textAlign: "center" }}>
        <motion.button
          id="scan-again-button" onClick={onReset}
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          style={{
            display: "inline-flex", alignItems: "center", gap: "0.55rem",
            background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)",
            padding: "0.85rem 2.5rem", fontWeight: 600, fontSize: "0.95rem",
            borderRadius: "50px", cursor: "pointer", boxShadow: "var(--shadow-sm)", transition: "all 0.2s"
          }}
        >
          <RotateCcw size={15} /> SCAN AGAIN
        </motion.button>
      </div>
    </motion.div>
  );
}
