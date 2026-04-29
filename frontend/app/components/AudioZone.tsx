// === frontend/app/components/AudioZone.tsx ===
"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic,
  MicOff,
  Square,
  Upload,
  Play,
  Pause,
  ArrowRight,
  AlertCircle,
  RotateCcw,
} from "lucide-react";

interface Props {
  onAnalyze: (blob: Blob, filename: string) => void;
  disabled?: boolean;
}

type ZoneTab = "record" | "upload";
type RecordState = "idle" | "recording" | "recorded";

const MAX_RECORD_SEC = 30;
const ACCEPTED_AUDIO = "audio/wav,audio/mp3,audio/mpeg,audio/ogg,audio/webm,audio/m4a,audio/flac";

function formatSecs(s: number) {
  const m = Math.floor(s / 60)
    .toString()
    .padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

/**
 * Decode any browser-supported audio (webm, ogg, mp3…) into a standard WAV blob
 * using the Web Audio API so librosa can always parse it server-side.
 */
async function convertToWav(inputBlob: Blob): Promise<Blob> {
  const arrayBuffer = await inputBlob.arrayBuffer();
  const audioCtx = new AudioContext({ sampleRate: 22050 });
  const decoded = await audioCtx.decodeAudioData(arrayBuffer);
  await audioCtx.close();

  const numChannels = 1; // mono
  const sampleRate  = decoded.sampleRate;
  const samples     = decoded.getChannelData(0); // first channel = mono
  const length      = samples.length;

  // WAV file layout: 44-byte header + PCM int16 data
  const buffer = new ArrayBuffer(44 + length * 2);
  const view   = new DataView(buffer);

  function writeStr(offset: number, str: string) {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  }

  writeStr(0, "RIFF");
  view.setUint32(4,  36 + length * 2,  true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16,            true);  // PCM chunk size
  view.setUint16(20, 1,             true);  // PCM format
  view.setUint16(22, numChannels,   true);
  view.setUint32(24, sampleRate,    true);
  view.setUint32(28, sampleRate * 2,true);  // byte rate
  view.setUint16(32, 2,             true);  // block align
  view.setUint16(34, 16,            true);  // bits per sample
  writeStr(36, "data");
  view.setUint32(40, length * 2,    true);

  // Clamp & write PCM int16
  for (let i = 0; i < length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([buffer], { type: "audio/wav" });
}

export default function AudioZone({ onAnalyze, disabled }: Props) {
  const [tab, setTab] = useState<ZoneTab>("record");
  const [recState, setRecState] = useState<RecordState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Waveform animation ──────────────────────────────────────────────────────
  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bufLen = analyser.frequencyBinCount;
    const dataArr = new Uint8Array(bufLen);
    analyser.getByteFrequencyData(dataArr);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const barW = Math.max(2, canvas.width / bufLen) * 2.5;
    let x = 0;
    for (let i = 0; i < bufLen; i++) {
      const barH = (dataArr[i] / 255) * canvas.height;
      const alpha = 0.4 + 0.6 * (dataArr[i] / 255);
      ctx.fillStyle = `rgba(0,255,136,${alpha})`;
      ctx.fillRect(x, canvas.height - barH, barW - 1, barH);
      x += barW;
    }

    animFrameRef.current = requestAnimationFrame(drawWaveform);
  }, []);

  // ── Start recording ─────────────────────────────────────────────────────────
  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      chunksRef.current = [];
      const mr = new MediaRecorder(stream, { mimeType: "audio/webm;codecs=opus" });
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = async () => {
        const rawBlob = new Blob(chunksRef.current, { type: "audio/webm" });
        stream.getTracks().forEach((t) => t.stop());
        audioCtx.close();
        cancelAnimationFrame(animFrameRef.current);

        // Convert webm→WAV so librosa can decode it server-side
        let finalBlob: Blob = rawBlob;
        try {
          finalBlob = await convertToWav(rawBlob);
        } catch (convErr) {
          console.warn("WAV conversion failed, sending raw webm:", convErr);
        }

        const url = URL.createObjectURL(finalBlob);
        setAudioBlob(finalBlob);
        setAudioUrl(url);
        setRecState("recorded");
      };
      mr.start(100);
      mediaRecorderRef.current = mr;
      setRecState("recording");
      setElapsed(0);

      drawWaveform();

      timerRef.current = setInterval(() => {
        setElapsed((prev) => {
          if (prev + 1 >= MAX_RECORD_SEC) {
            mr.stop();
            if (timerRef.current) clearInterval(timerRef.current);
            return MAX_RECORD_SEC;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setError("Microphone access denied. Allow mic permission and try again.");
    }
  };

  // ── Stop recording ──────────────────────────────────────────────────────────
  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) clearInterval(timerRef.current);
    cancelAnimationFrame(animFrameRef.current);
  };

  // ── Reset ───────────────────────────────────────────────────────────────────
  const reset = () => {
    stopRecording();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(null);
    setAudioUrl(null);
    setRecState("idle");
    setElapsed(0);
    setUploadFile(null);
    setError(null);
    setIsPlaying(false);
  };

  // ── Audio playback toggle ───────────────────────────────────────────────────
  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) { audioRef.current.pause(); setIsPlaying(false); }
    else { audioRef.current.play(); setIsPlaying(true); }
  };

  useEffect(() => {
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // ── Upload handling ─────────────────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) { setError("File too large (max 50 MB)."); return; }
    setUploadFile(f);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(URL.createObjectURL(f));
  };

  const activeBlob = tab === "record" ? audioBlob : uploadFile;
  const activeFilename =
    tab === "record" ? "recording.wav" : (uploadFile?.name ?? "audio.wav");
  const canAnalyze = !!activeBlob && !disabled;

  // ── Canvas idle idle static bars ─────────────────────────────────────────
  useEffect(() => {
    if (recState !== "idle") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const bars = 40;
    const barW = canvas.width / bars - 1;
    for (let i = 0; i < bars; i++) {
      const h = 4 + Math.sin(i * 0.5) * 3;
      ctx.fillStyle = "var(--border)";
      ctx.fillRect(i * (barW + 1), canvas.height - h, barW, h);
    }
  }, [recState, tab]);

  const tabStyle = (active: boolean): React.CSSProperties => ({
    flex: 1,
    padding: "0.6rem",
    background: active ? "var(--accent-dim)" : "transparent",
    color: active ? "var(--accent)" : "var(--text-muted)",
    border: "none",
    borderBottom: active ? "2px solid var(--purple)" : "2px solid transparent",
    fontSize: "0.85rem",
    fontWeight: 600,
    cursor: "pointer",
    fontFamily: "inherit",
    transition: "all 0.15s",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* Tab bar */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--border)" }}>
        <button id="tab-record" style={tabStyle(tab === "record")} onClick={() => { reset(); setTab("record"); }}>
          <Mic size={12} style={{ marginRight: 6, verticalAlign: "middle" }} />
          Record
        </button>
        <button id="tab-upload" style={tabStyle(tab === "upload")} onClick={() => { reset(); setTab("upload"); }}>
          <Upload size={12} style={{ marginRight: 6, verticalAlign: "middle" }} />
          Upload
        </button>
      </div>

      {/* ── Record tab ── */}
      {tab === "record" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* Waveform canvas */}
          <div
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius)",
              position: "relative",
              height: 100,
              overflow: "hidden",
            }}
          >
            <canvas
              ref={canvasRef}
              width={800}
              height={100}
              style={{ width: "100%", height: "100%", display: "block" }}
            />
            {recState === "recording" && (
              <div
                style={{
                  position: "absolute",
                  top: 8,
                  right: 10,
                  fontSize: "0.85rem",
                  color: "var(--purple)",
                  fontWeight: 700,
                }}
              >
                {formatSecs(elapsed)} / {formatSecs(MAX_RECORD_SEC)}
              </div>
            )}
          </div>

          <AnimatePresence mode="wait">
            {recState === "idle" && (
              <motion.button
                key="start"
                id="start-recording"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={startRecording}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "center",
                  gap: "0.5rem", width: "100%", padding: "0.9rem", borderRadius: "50px",
                  background: "var(--purple-dim)", border: "1px solid var(--purple)",
                  color: "var(--purple)", fontWeight: 600, fontSize: "0.95rem",
                  cursor: "pointer", transition: "all 0.2s"
                }}
              >
                <Mic size={18} /> Start Recording
              </motion.button>
            )}

            {recState === "recording" && (
              <motion.button
                key="stop"
                id="stop-recording"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={stopRecording}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "center",
                  gap: "0.5rem", width: "100%", padding: "0.9rem", borderRadius: "50px",
                  background: "var(--red-dim)", border: "1px solid var(--red)",
                  color: "var(--red)", fontWeight: 600, fontSize: "0.95rem",
                  cursor: "pointer", transition: "all 0.2s"
                }}
              >
                <Square size={16} /> Stop Recording
              </motion.button>
            )}

            {recState === "recorded" && audioUrl && (
              <motion.div
                key="playback"
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                style={{
                  display: "flex", alignItems: "center", gap: "0.75rem",
                  padding: "0.75rem", border: "1px solid var(--border)", borderRadius: "var(--radius)",
                  background: "var(--surface)",
                }}
              >
                {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                <audio
                  ref={audioRef}
                  src={audioUrl}
                  onEnded={() => setIsPlaying(false)}
                  style={{ display: "none" }}
                />
                <button
                  id="toggle-playback"
                  onClick={togglePlay}
                  style={{
                    width: 36, height: 36, background: "var(--purple-dim)",
                    border: "none", color: "var(--purple)", borderRadius: "50%",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    cursor: "pointer", flexShrink: 0,
                  }}
                >
                  {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                </button>
                <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", flex: 1 }}>
                  Recording — {formatSecs(elapsed)}s
                </span>
                <button
                  id="discard-recording"
                  onClick={reset}
                  style={{
                    background: "transparent", border: "none", color: "var(--text-muted)",
                    cursor: "pointer", display: "flex", alignItems: "center",
                  }}
                >
                  <RotateCcw size={14} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* ── Upload tab ── */}
      {tab === "upload" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_AUDIO}
            style={{ display: "none" }}
            onChange={handleFileChange}
            id="audio-file-input"
          />

          <div
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: "2px dashed var(--border)", background: "var(--surface)", borderRadius: "var(--radius)",
              minHeight: 120, display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", gap: "0.6rem",
              cursor: "pointer", padding: "1.5rem",
            }}
          >
            {uploadFile ? (
              <>
                <MicOff size={28} color="var(--purple)" strokeWidth={1.4} />
                <span style={{ fontSize: "0.85rem", color: "var(--text)" }}>{uploadFile.name}</span>
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                  {(uploadFile.size / 1024).toFixed(1)} KB — click to change
                </span>
                {audioUrl && (
                  // eslint-disable-next-line jsx-a11y/media-has-caption
                  <audio controls src={audioUrl} style={{ marginTop: "0.5rem", width: "100%", maxWidth: 320 }} />
                )}
              </>
            ) : (
              <>
                <Upload size={28} color="var(--text-muted)" strokeWidth={1.4} />
                <span style={{ fontSize: "0.85rem", color: "var(--text)" }}>Click to browse audio</span>
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                  WAV · MP3 · OGG · WEBM · M4A · max 50 MB
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            style={{
              display: "flex", alignItems: "center", gap: "0.5rem",
              color: "var(--red)", fontSize: "0.85rem", padding: "0.75rem",
              border: "1px solid var(--red-dim)", background: "var(--red-dim)", borderRadius: "var(--radius-sm)"
            }}
          >
            <AlertCircle size={14} /> {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* CTA */}
      <motion.button
        id="analyze-audio-button"
        disabled={!canAnalyze}
        onClick={() => activeBlob && onAnalyze(activeBlob, activeFilename)}
        whileHover={canAnalyze ? { scale: 1.01 } : {}}
        whileTap={canAnalyze ? { scale: 0.99 } : {}}
        style={{
          width: "100%", padding: "1rem", borderRadius: "50px",
          background: canAnalyze ? "var(--purple)" : "var(--surface)",
          color: canAnalyze ? "#fff" : "var(--text-muted)",
          border: `1px solid ${canAnalyze ? "var(--purple)" : "var(--border)"}`,
          fontWeight: 600, fontSize: "1rem",
          display: "flex", alignItems: "center",
          justifyContent: "center", gap: "0.6rem",
          cursor: canAnalyze ? "pointer" : "not-allowed",
          transition: "background 0.2s, color 0.2s, border-color 0.2s",
        }}
      >
        Analyze Sound <ArrowRight size={18} />
      </motion.button>
    </div>
  );
}
