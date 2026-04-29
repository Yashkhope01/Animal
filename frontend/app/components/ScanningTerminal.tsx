// === frontend/app/components/ScanningTerminal.tsx ===
"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

const LOG_LINES = [
  "Initializing MobileNetV2 classifier...",
  "Loading visual feature extractors...",
  "Analyzing facial muscle tension...",
  "Mapping behavioral emotion patterns...",
  "Cross-referencing breed database...",
  "Calculating confidence vectors...",
  "Generating care recommendations...",
  "Finalizing diagnostic report...",
];

const TOTAL_DURATION_MS = 3200;

function padTwo(n: number) {
  return n.toString().padStart(2, "0");
}

function nowTimestamp() {
  const d = new Date();
  return `${padTwo(d.getHours())}:${padTwo(d.getMinutes())}:${padTwo(d.getSeconds())}`;
}

interface LogEntry {
  text: string;
  ts: string;
}

export default function ScanningTerminal() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [progress, setProgress] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLogs([]);
    setProgress(0);

    const stagger = TOTAL_DURATION_MS / LOG_LINES.length;
    const timers: ReturnType<typeof setTimeout>[] = [];

    LOG_LINES.forEach((line, i) => {
      timers.push(
        setTimeout(() => {
          setLogs((prev) => [...prev, { text: line, ts: nowTimestamp() }]);
        }, stagger * i)
      );
    });

    // Smooth progress bar
    const startTime = Date.now();
    const raf = { id: 0 };
    const tick = () => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min((elapsed / TOTAL_DURATION_MS) * 100, 100);
      setProgress(pct);
      if (pct < 100) raf.id = requestAnimationFrame(tick);
    };
    raf.id = requestAnimationFrame(tick);

    return () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf.id);
    };
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <motion.div
      id="scanning-terminal"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.35 }}
      style={{
        background: "#000",
        border: "1px solid var(--accent)",
        overflow: "hidden",
      }}
    >
      {/* Header bar */}
      <div
        style={{
          background: "var(--surface)",
          borderBottom: "1px solid var(--border)",
          padding: "0.55rem 1rem",
          display: "flex",
          alignItems: "center",
          gap: "0.55rem",
        }}
      >
        <span
          className="pulse-dot"
          style={{
            display: "inline-block",
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: "var(--accent)",
          }}
        />
        <span
          className="pixel-font"
          style={{ fontSize: "1.1rem", color: "var(--accent)", letterSpacing: "0.1em" }}
        >
          ● NEURAL NET ACTIVE
        </span>
      </div>

      {/* Log output */}
      <div
        style={{
          padding: "1rem",
          minHeight: 200,
          maxHeight: 260,
          overflowY: "auto",
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: "0.8rem",
          lineHeight: 1.8,
          color: "var(--accent)",
        }}
      >
        {logs.map((entry, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
          >
            <span style={{ color: "#444", marginRight: "0.75rem" }}>[{entry.ts}]</span>
            <span style={{ color: "var(--text-muted)", marginRight: "0.4rem" }}>&gt;</span>
            {entry.text}
          </motion.div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Progress bar */}
      <div
        style={{
          height: 3,
          background: "var(--border)",
          position: "relative",
        }}
      >
        <div
          style={{
            height: "100%",
            background: "var(--accent)",
            width: `${progress}%`,
            transition: "width 0.05s linear",
            boxShadow: "0 0 8px var(--accent)",
          }}
        />
      </div>

      <div
        style={{
          padding: "0.4rem 1rem",
          display: "flex",
          justifyContent: "space-between",
          fontSize: "0.7rem",
          color: "var(--text-muted)",
        }}
      >
        <span>PROCESSING</span>
        <span>{Math.round(progress)}%</span>
      </div>
    </motion.div>
  );
}
