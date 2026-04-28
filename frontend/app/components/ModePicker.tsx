// === frontend/app/components/ModePicker.tsx ===
"use client";

import { motion } from "framer-motion";
import { ImageIcon, Mic, Activity } from "lucide-react";

interface Props {
  onSelect: (mode: "image" | "audio" | "monitor") => void;
}

const cards = [
  {
    mode: "image" as const,
    icon: <ImageIcon size={30} strokeWidth={2} />,
    label: "Image Scan",
    desc: "Upload or drag a photo of your pet",
    accent: "var(--accent)",
    accentDim: "var(--accent-dim)",
  },
  {
    mode: "audio" as const,
    icon: <Mic size={30} strokeWidth={2} />,
    label: "Audio Scan",
    desc: "Record or upload a pet vocal / audio clip",
    accent: "var(--purple)",
    accentDim: "var(--purple-dim)",
  },
  {
    mode: "monitor" as const,
    icon: <Activity size={30} strokeWidth={2} />,
    label: "Live Monitor",
    desc: "Real-time webcam or video tracking",
    accent: "var(--green)",
    accentDim: "var(--green-dim)",
  },
];

export default function ModePicker({ onSelect }: Props) {
  return (
    <div>
      <p
        style={{
          color: "var(--text)",
          fontSize: "1.1rem",
          fontWeight: 600,
          marginBottom: "1.25rem",
        }}
      >
        Choose Analysis Mode
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1rem",
        }}
      >
        {cards.map((card) => (
          <motion.button
            key={card.mode}
            id={`mode-${card.mode}`}
            onClick={() => onSelect(card.mode)}
            whileHover={{ scale: 1.02, borderColor: card.accent }}
            whileTap={{ scale: 0.98 }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="modern-card"
            style={{
              padding: "2.5rem 1.5rem",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "1rem",
              cursor: "pointer",
            }}
          >
            <div
              style={{
                width: 60,
                height: 60,
                background: card.accentDim,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: card.accent,
                marginBottom: "0.5rem"
              }}
            >
              {card.icon}
            </div>

            <span
              style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em" }}
            >
              {card.label}
            </span>

            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", textAlign: "center" }}>
              {card.desc}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
