// === frontend/app/components/TimelineChart.tsx ===
"use client";

import {
  ResponsiveContainer,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Line,
} from "recharts";
import { motion } from "framer-motion";

export interface TimelinePoint {
  time_sec: number;
  emotion: string;
  confidence: number;
  all_scores: Record<string, number>;
}

interface TimelineChartProps {
  data: TimelinePoint[];
}

const EMOTION_COLORS: Record<string, string> = {
  Happy: "#00ff88",
  Sad: "#3b82f6",
  Angry: "#ff3b3b",
  Relaxed: "#a855f7",
};

export default function TimelineChart({ data }: TimelineChartProps) {
  if (!data || data.length === 0) return null;

  // Flatten the data for recharts
  const chartData = data.map((point) => ({
    time_sec: point.time_sec,
    formattedTime: `${point.time_sec.toFixed(1)}s`,
    topEmotion: point.emotion,
    topConfidence: point.confidence,
    Happy: Math.round(point.all_scores.Happy * 100),
    Sad: Math.round(point.all_scores.Sad * 100),
    Angry: Math.round(point.all_scores.Angry * 100),
    Relaxed: Math.round(point.all_scores.Relaxed * 100),
  }));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          padding: "0.75rem",
          color: "var(--text)"
        }}>
          <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--text-muted)" }}>Time: {label}</p>
          <div style={{ marginTop: "0.5rem", display: "flex", flexDirection: "column", gap: "0.25rem" }}>
            {payload.map((entry: any) => (
              <div key={entry.name} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ color: entry.color, fontWeight: "bold" }}>{entry.name}:</span>
                <span>{entry.value}%</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        width: "100%",
        height: 350,
        background: "var(--surface)",
        border: "1px solid var(--border)",
        padding: "1rem",
        marginTop: "1.5rem"
      }}
    >
      <div style={{ marginBottom: "1rem" }}>
        <p className="pixel-font" style={{ fontSize: "1.2rem", color: "var(--accent)" }}>
          EMOTIONAL ARC
        </p>
        <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
          Tracking emotional trajectory over time.
        </p>
      </div>
      <div style={{ width: "100%", height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
            <XAxis 
              dataKey="formattedTime" 
              stroke="#888" 
              fontSize={12} 
              tickMargin={10}
            />
            <YAxis 
              stroke="#888" 
              fontSize={12} 
              domain={[0, 100]}
              tickFormatter={(val) => `${val}%`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
            
            <Line type="monotone" dataKey="Happy" stroke={EMOTION_COLORS.Happy} strokeWidth={2} dot={false} activeDot={{ r: 6 }} />
            <Line type="monotone" dataKey="Relaxed" stroke={EMOTION_COLORS.Relaxed} strokeWidth={2} dot={false} activeDot={{ r: 6 }} />
            <Line type="monotone" dataKey="Sad" stroke={EMOTION_COLORS.Sad} strokeWidth={2} dot={false} activeDot={{ r: 6 }} />
            <Line type="monotone" dataKey="Angry" stroke={EMOTION_COLORS.Angry} strokeWidth={2} dot={false} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
