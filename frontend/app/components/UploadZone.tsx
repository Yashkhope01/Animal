// === frontend/app/components/UploadZone.tsx ===
"use client";

import { useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { UploadCloud, ImageIcon, XCircle, ArrowRight, AlertCircle } from "lucide-react";
import BorderGlow from "./BorderGlow";

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

interface Props {
  onAnalyze: (file: File) => void;
  disabled?: boolean;
}

type ZoneState = "idle" | "dragging" | "preview";

export default function UploadZone({ onAnalyze, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<ZoneState>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const processFile = useCallback((f: File) => {
    setError(null);

    if (!ACCEPTED.includes(f.type)) {
      setError("Unsupported format. Please upload JPG, PNG, or WEBP.");
      return;
    }
    if (f.size > MAX_SIZE) {
      setError("File exceeds 10 MB limit.");
      return;
    }

    const url = URL.createObjectURL(f);
    setFile(f);
    setPreviewUrl(url);
    setState("preview");
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setState("idle");
      const dropped = e.dataTransfer.files[0];
      if (dropped) processFile(dropped);
    },
    [processFile]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) processFile(selected);
    e.target.value = "";
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setState("idle");
    setError(null);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* Drop zone */}
      <BorderGlow borderRadius={16} glowColor="var(--accent)" animated={state === "dragging"} className="w-full">
        <motion.div
          id="upload-dropzone"
          onClick={() => state !== "preview" && inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setState("dragging");
          }}
          onDragLeave={() => setState(file ? "preview" : "idle")}
          onDrop={handleDrop}
          animate={{
            scale: state === "dragging" ? 1.02 : 1,
            borderColor:
              state === "dragging"
                ? "transparent"
                : state === "preview"
                ? "transparent"
                : "var(--border)",
            boxShadow:
              state === "dragging" ? "none" : "none",
          }}
          transition={{ duration: 0.15 }}
          style={{
            border: "2px dashed",
            borderRadius: "var(--radius)",
            background: "var(--surface)",
            cursor: state === "preview" ? "default" : "pointer",
            minHeight: 260,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            overflow: "hidden",
            width: "100%"
          }}
        >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          style={{ display: "none" }}
          onChange={handleChange}
          id="file-input"
        />

        <AnimatePresence mode="wait">
          {state !== "preview" ? (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "0.75rem",
                padding: "2.5rem",
                textAlign: "center",
              }}
            >
              <UploadCloud
                size={42}
                color={state === "dragging" ? "var(--accent)" : "var(--text-muted)"}
                strokeWidth={1.4}
              />
              <p
                style={{
                  color: state === "dragging" ? "var(--accent)" : "var(--text)",
                  fontWeight: 500,
                  fontSize: "0.95rem",
                }}
              >
                {state === "dragging" ? "Drop it here" : "Drag & drop a pet photo"}
              </p>
              <p style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>
                or click to browse &nbsp;·&nbsp; JPG, PNG, WEBP &nbsp;·&nbsp; max 10 MB
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="preview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              style={{ width: "100%", height: "100%", position: "relative" }}
            >
              {previewUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Pet preview"
                  style={{
                    width: "100%",
                    height: 260,
                    objectFit: "contain",
                    background: "var(--bg)",
                    borderRadius: "var(--radius)",
                  }}
                />
              )}

              {/* File info bar */}
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  background: "var(--glass-bg)",
                  backdropFilter: "blur(8px)",
                  padding: "0.75rem",
                  borderBottomLeftRadius: "var(--radius)",
                  borderBottomRightRadius: "var(--radius)",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <ImageIcon size={14} color="var(--accent)" />
                <span
                  style={{
                    color: "var(--text)",
                    fontSize: "0.78rem",
                    flex: 1,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {file?.name}
                </span>
                <span style={{ color: "var(--text-muted)", fontSize: "0.72rem", flexShrink: 0 }}>
                  {file ? formatSize(file.size) : ""}
                </span>
                <button
                  id="remove-image"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleReset();
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    color: "var(--text-muted)",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <XCircle size={16} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      </BorderGlow>

      {/* Inline error */}
      <AnimatePresence>
        {error && (
          <motion.div
            key="error"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              color: "var(--red)",
              fontSize: "0.82rem",
              padding: "0.75rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--red-dim)",
              background: "var(--red-dim)",
            }}
          >
            <AlertCircle size={14} />
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* CTA */}
      <motion.button
        id="analyze-button"
        disabled={!file || disabled}
        onClick={() => file && onAnalyze(file)}
        whileHover={file && !disabled ? { scale: 1.01 } : {}}
        whileTap={file && !disabled ? { scale: 0.99 } : {}}
        style={{
          width: "100%",
          padding: "1rem",
          borderRadius: "50px",
          background: file && !disabled ? "var(--accent)" : "var(--surface)",
          color: file && !disabled ? "#fff" : "var(--text-muted)",
          border: `1px solid ${file && !disabled ? "var(--accent)" : "var(--border)"}`,
          fontWeight: 600,
          fontSize: "1rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.6rem",
          cursor: file && !disabled ? "pointer" : "not-allowed",
          transition: "background 0.2s, color 0.2s, border-color 0.2s",
        }}
      >
        Analyze Emotion
        <ArrowRight size={18} />
      </motion.button>
    </div>
  );
}
