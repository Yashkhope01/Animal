// === frontend/app/components/ErrorBoundary.tsx ===
"use client";

import React from "react";
import { AlertTriangle, RefreshCw, WifiOff, Clock, Server } from "lucide-react";

// ── Class Error Boundary ──────────────────────────────────────────────────────

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[ErrorBoundary]", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        style={{
          minHeight: "100vh",
          background: "var(--bg)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2rem",
        }}
      >
        <div
          style={{
            border: "1px solid var(--red)",
            background: "var(--surface)",
            padding: "2.5rem",
            maxWidth: 520,
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              marginBottom: "1.5rem",
            }}
          >
            <AlertTriangle size={20} color="var(--red)" />
            <span
              className="pixel-font"
              style={{ fontSize: "1.6rem", color: "var(--red)" }}
            >
              SYSTEM CRASH
            </span>
          </div>

          <p style={{ color: "var(--text-muted)", marginBottom: "1rem", fontSize: "0.85rem" }}>
            An unhandled render error occurred. See below for details.
          </p>

          <div
            style={{
              background: "#000",
              border: "1px solid var(--border)",
              padding: "1rem",
              fontFamily: "monospace",
              fontSize: "0.8rem",
              color: "var(--red)",
              wordBreak: "break-all",
              marginBottom: "2rem",
              maxHeight: 160,
              overflowY: "auto",
            }}
          >
            {this.state.error?.message ?? "Unknown error"}
          </div>

          <button
            id="error-boundary-restart"
            onClick={this.handleReset}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "var(--accent)",
              color: "#000",
              border: "none",
              padding: "0.75rem 1.5rem",
              fontWeight: 600,
              fontSize: "0.85rem",
              letterSpacing: "0.08em",
              cursor: "pointer",
              textTransform: "uppercase",
            }}
          >
            <RefreshCw size={15} />
            RESTART
          </button>
        </div>
      </div>
    );
  }
}

// ── Functional API Error Card ─────────────────────────────────────────────────

interface ApiErrorCardProps {
  code?: string;
  message: string;
  onRetry?: () => void;
}

const CODE_META: Record<string, { icon: React.ReactNode; label: string; color: string }> = {
  TIMEOUT: {
    icon: <Clock size={18} />,
    label: "REQUEST TIMEOUT",
    color: "#f59e0b",
  },
  NETWORK_ERROR: {
    icon: <WifiOff size={18} />,
    label: "NETWORK ERROR",
    color: "var(--red)",
  },
  SERVER_ERROR: {
    icon: <Server size={18} />,
    label: "SERVER ERROR",
    color: "var(--red)",
  },
};

export function ApiErrorCard({ code = "SERVER_ERROR", message, onRetry }: ApiErrorCardProps) {
  const meta = CODE_META[code] ?? CODE_META.SERVER_ERROR;

  return (
    <div
      style={{
        border: `1px solid ${meta.color}`,
        background: "var(--surface)",
        padding: "1.5rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", color: meta.color }}>
        {meta.icon}
        <span
          className="pixel-font"
          style={{ fontSize: "1.3rem", letterSpacing: "0.05em" }}
        >
          {meta.label}
        </span>
      </div>

      <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: 1.5 }}>
        {message}
      </p>

      {onRetry && (
        <button
          id="api-error-retry"
          onClick={onRetry}
          style={{
            alignSelf: "flex-start",
            display: "flex",
            alignItems: "center",
            gap: "0.4rem",
            background: "transparent",
            border: `1px solid ${meta.color}`,
            color: meta.color,
            padding: "0.5rem 1rem",
            fontSize: "0.78rem",
            fontWeight: 600,
            letterSpacing: "0.07em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          <RefreshCw size={13} />
          RETRY
        </button>
      )}
    </div>
  );
}
