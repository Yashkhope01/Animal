// === frontend/app/components/MoodSuggestions.tsx ===
"use client";

import { motion } from "framer-motion";
import { CheckCircle, XCircle, AlertTriangle, Thermometer, Clock } from "lucide-react";

interface Suggestion {
  urgency: "low" | "medium" | "high";
  urgencyLabel: string;
  summary: string;
  dos: string[];
  donts: string[];
  watchFor: string[];
  timeframe: string;
}

const SUGGESTIONS: Record<string, Suggestion> = {
  Happy: {
    urgency: "low",
    urgencyLabel: "All Good",
    summary: "Your pet is thriving! This is the ideal window for bonding activities, training reinforcement, and introducing enrichment.",
    timeframe: "Maintain routine",
    dos: [
      "Schedule an interactive play session right now — happy pets retain training 3× better",
      "Introduce a new toy, puzzle feeder, or explore a new route on walks",
      "Take photos/videos to build a mood log — helpful for vet consultations",
      "Reinforce positive behaviour with treats within 2 seconds of the action",
    ],
    donts: [
      "Don't skip meals or change diet abruptly — maintain the routine that's working",
      "Don't overstimulate with back-to-back visitors or loud gatherings",
      "Don't skip the next vet check-up just because your pet seems well",
    ],
    watchFor: [
      "Any sudden change from happy to withdrawn within 24 hours",
      "Loss of appetite despite being active",
      "Increased water consumption without diet change",
    ],
  },
  Relaxed: {
    urgency: "low",
    urgencyLabel: "Calm & Stable",
    summary: "Your pet is in a calm, content state. Use this opportunity for gentle care tasks and deepening your bond.",
    timeframe: "Ideal window for care",
    dos: [
      "Perform grooming — nail trimming, ear cleaning, brushing work best on relaxed pets",
      "Practice vet-desensitisation: gently touch paws, open mouth, check ears",
      "Slow blink back at your cat if it makes eye contact — it communicates mutual trust",
      "Do a quick body scan: check for lumps, ticks, sore spots while pet is still",
    ],
    donts: [
      "Don't disrupt the calm with sudden loud noises or roughhousing",
      "Don't mistake relaxed for lethargic — if pet won't move for food, that's different",
      "Don't change their resting spot unexpectedly",
    ],
    watchFor: [
      "Lethargy (won't respond to food or favourite toy) — different from relaxed",
      "Glazed or half-open eyes outside of sleep — possible fever",
      "Belly noticeably bloated or hard to touch",
    ],
  },
  Sad: {
    urgency: "medium",
    urgencyLabel: "Needs Attention",
    summary: "Your pet is showing signs of low mood. This requires immediate environmental intervention and close monitoring over the next 24–48 hours.",
    timeframe: "Act within 24 hours",
    dos: [
      "Sit quietly near your pet without forcing interaction — let them come to you",
      "Offer their favourite high-value treat by hand — rebuilds positive association",
      "Increase slow, gentle physical contact: long steady strokes along the spine",
      "Rule out physical pain — gently palpate belly, check gait, examine paws",
      "Add light enrichment: a treat-stuffed Kong, new scent (catnip/lavender diffuser)",
    ],
    donts: [
      "Don't punish or ignore the behaviour — it will deepen withdrawal",
      "Don't force play or loud activities",
      "Don't change diet, location, or routine right now — stability helps",
    ],
    watchFor: [
      "Sadness persisting beyond 48 hours without improvement",
      "Complete refusal to eat for more than 24 hours — veterinary emergency",
      "Excessive vocalisation (howling, whining at night)",
      "Self-isolation in dark corners combined with shivering",
    ],
  },
  Angry: {
    urgency: "high",
    urgencyLabel: "Act Immediately",
    summary: "Your pet is in a heightened aggression state. Prioritise safety for yourself, children, and other animals. Do not force interaction.",
    timeframe: "Immediate action required",
    dos: [
      "Calmly and slowly remove yourself from the immediate area",
      "Identify and remove the trigger: unfamiliar animal, person, loud noise, or pain",
      "Give your pet access to a quiet, enclosed safe space (crate, small room)",
      "Use a calm, low monotone voice from a distance — do not rush or shout",
      "Wait for full de-escalation (relaxed body, soft eyes) before re-approaching",
    ],
    donts: [
      "NEVER use physical punishment — it escalates aggression and causes lasting fear",
      "Don't make direct prolonged eye contact — this is perceived as a threat",
      "Don't corner your pet — always leave an escape route",
      "Don't allow children near the pet until fully de-escalated",
    ],
    watchFor: [
      "Aggression that appears suddenly for no obvious reason — possible pain or neurological issue",
      "Biting that breaks skin — wash wound immediately and seek medical attention",
      "Aggression getting worse over several days — vet consultation required",
      "Resource guarding (food, toys) becoming dangerous — contact a certified behaviourist",
    ],
  },
};

const URGENCY_CONFIG = {
  low: { color: "#00ff88", bg: "rgba(0,255,136,0.08)", icon: <CheckCircle size={16} /> },
  medium: { color: "#f59e0b", bg: "rgba(245,158,11,0.08)", icon: <AlertTriangle size={16} /> },
  high: { color: "#ff3b3b", bg: "rgba(255,59,59,0.08)", icon: <AlertTriangle size={16} /> },
};

interface Props {
  emotion: string;
}

export default function MoodSuggestions({ emotion }: Props) {
  const suggestion = SUGGESTIONS[emotion];
  if (!suggestion) return null;

  const urgency = URGENCY_CONFIG[suggestion.urgency];

  return (
    <motion.div
      id="mood-suggestions"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.2 }}
      style={{ marginTop: "2rem" }}
    >
      {/* Section header */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem" }}>
        <Thermometer size={16} color={urgency.color} />
        <span className="pixel-font" style={{ fontSize: "1.4rem", color: "var(--text)", letterSpacing: "0.05em" }}>
          MOOD GUIDANCE
        </span>
        <span
          style={{
            display: "inline-flex", alignItems: "center", gap: "0.35rem",
            fontSize: "0.68rem", letterSpacing: "0.1em", textTransform: "uppercase",
            padding: "0.2rem 0.65rem",
            border: `1px solid ${urgency.color}`,
            color: urgency.color,
            background: urgency.bg,
          }}
        >
          {urgency.icon} {suggestion.urgencyLabel}
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: "0.3rem", fontSize: "0.68rem", color: "var(--text-muted)", marginLeft: "auto" }}>
          <Clock size={11} /> {suggestion.timeframe}
        </span>
      </div>

      {/* Summary banner */}
      <div
        style={{
          padding: "1rem 1.25rem",
          background: urgency.bg,
          border: `1px solid ${urgency.color}33`,
          marginBottom: "1.25rem",
          fontSize: "0.86rem",
          color: "var(--text)",
          lineHeight: 1.6,
          borderLeft: `3px solid ${urgency.color}`,
        }}
      >
        {suggestion.summary}
      </div>

      {/* Do / Don't grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
        {/* DO */}
        <div style={{ background: "var(--surface)", border: "1px solid #00ff8822", padding: "1.25rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.9rem" }}>
            <CheckCircle size={15} color="#00ff88" />
            <span className="pixel-font" style={{ fontSize: "1.1rem", color: "#00ff88", letterSpacing: "0.08em" }}>DO</span>
          </div>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            {suggestion.dos.map((item, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * i }}
                style={{ display: "flex", gap: "0.6rem", fontSize: "0.81rem", color: "var(--text)", lineHeight: 1.5 }}
              >
                <span style={{ color: "#00ff88", flexShrink: 0, fontSize: "0.7rem", marginTop: "0.2rem" }}>▶</span>
                {item}
              </motion.li>
            ))}
          </ul>
        </div>

        {/* DON'T */}
        <div style={{ background: "var(--surface)", border: "1px solid #ff3b3b22", padding: "1.25rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.9rem" }}>
            <XCircle size={15} color="var(--red)" />
            <span className="pixel-font" style={{ fontSize: "1.1rem", color: "var(--red)", letterSpacing: "0.08em" }}>DON&apos;T</span>
          </div>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            {suggestion.donts.map((item, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * i }}
                style={{ display: "flex", gap: "0.6rem", fontSize: "0.81rem", color: "var(--text)", lineHeight: 1.5 }}
              >
                <span style={{ color: "var(--red)", flexShrink: 0, fontSize: "0.7rem", marginTop: "0.2rem" }}>✕</span>
                {item}
              </motion.li>
            ))}
          </ul>
        </div>
      </div>

      {/* Watch For */}
      <div style={{ background: "var(--surface)", border: "1px solid #f59e0b22", padding: "1.25rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.9rem" }}>
          <AlertTriangle size={15} color="#f59e0b" />
          <span className="pixel-font" style={{ fontSize: "1.1rem", color: "#f59e0b", letterSpacing: "0.08em" }}>WATCH FOR</span>
          <span style={{ fontSize: "0.65rem", color: "var(--text-muted)", letterSpacing: "0.06em", marginLeft: "0.5rem" }}>— consult a vet if observed</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          {suggestion.watchFor.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.06 * i }}
              style={{
                fontSize: "0.78rem", color: "#f59e0b",
                border: "1px solid #f59e0b33",
                padding: "0.35rem 0.75rem",
                background: "rgba(245,158,11,0.06)",
                lineHeight: 1.4,
              }}
            >
              ⚠ {item}
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
