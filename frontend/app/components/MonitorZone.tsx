// === frontend/app/components/MonitorZone.tsx ===
"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Upload, Square, Activity, AlertCircle, Video } from "lucide-react";
import TimelineChart, { type TimelinePoint } from "./TimelineChart";
import { analyzeImage, analyzeVideo } from "../lib/api";
import BorderGlow from "./BorderGlow";

type MonitorInputType = "webcam" | "upload" | null;

export default function MonitorZone() {
  const [inputType, setInputType] = useState<MonitorInputType>(null);
  
  // Webcam state
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const monitorInterval = useRef<NodeJS.Timeout | null>(null);
  
  // Shared state
  const [timelineData, setTimelineData] = useState<TimelinePoint[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isProcessingVideo, setIsProcessingVideo] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  
  const stopMonitoring = useCallback(() => {
    setIsMonitoring(false);
    if (monitorInterval.current) {
      clearInterval(monitorInterval.current);
      monitorInterval.current = null;
    }
  }, []);

  // Clean up function for webcam
  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsWebcamActive(false);
    stopMonitoring();
  }, [stopMonitoring]);

  const startWebcam = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      streamRef.current = stream;
      setIsWebcamActive(true);
    } catch (err) {
      setError("Could not access webcam. Please check permissions.");
    }
  };

  const startMonitoring = () => {
    if (!isWebcamActive || !videoRef.current || !canvasRef.current) return;
    
    setTimelineData([]);
    setIsMonitoring(true);
    setError(null);
    
    let timeSec = 0;
    
    monitorInterval.current = setInterval(async () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) return;
      
      // Draw video frame to canvas
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Convert to blob
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        
        try {
          const file = new File([blob], `frame_${timeSec}.jpg`, { type: "image/jpeg" });
          const result = await analyzeImage(file);
          
          const newPoint: TimelinePoint = {
            time_sec: timeSec,
            emotion: result.emotion,
            confidence: result.confidence,
            all_scores: result.all_scores
          };
          
          setTimelineData(prev => [...prev, newPoint]);
        } catch (err) {
          console.error("Frame analysis failed:", err);
        }
        
        timeSec += 0.5; // Increment by 500ms
      }, "image/jpeg", 0.8);
      
    }, 500); // Sample every 500ms
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > 50 * 1024 * 1024) {
      setError("Video must be under 50 MB.");
      return;
    }
    
    setError(null);
    setTimelineData([]);
    setVideoUrl(URL.createObjectURL(file));
    setIsProcessingVideo(true);
    
    try {
      const res = await analyzeVideo(file);
      if (res.timeline) {
        setTimelineData(res.timeline);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze video.");
    } finally {
      setIsProcessingVideo(false);
    }
  };

  // Clean up on unmount
  useEffect(() => {
    return stopWebcam;
  }, [stopWebcam]);

  // Mode Selection Screen
  if (!inputType) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <p style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--text)", marginBottom: "0.5rem" }}>
          Select Monitoring Source
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <BorderGlow borderRadius={16} glowColor="var(--accent)" animated={true}>
            <button
              onClick={() => { setInputType("webcam"); startWebcam(); }}
              className="modern-card h-full w-full"
              style={{
                padding: "2.5rem 1.5rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem",
                cursor: "pointer", color: "var(--accent)"
              }}
            >
              <Camera size={32} />
              <span style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em" }}>Live Webcam</span>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textAlign: "center" }}>Real-time emotion tracking from your camera</span>
            </button>
          </BorderGlow>
          
          <BorderGlow borderRadius={16} glowColor="#3b82f6" animated={true}>
            <button
              onClick={() => setInputType("upload")}
              className="modern-card h-full w-full"
              style={{
                padding: "2.5rem 1.5rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem",
                cursor: "pointer", color: "#3b82f6"
              }}
            >
              <Upload size={32} />
              <span style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em" }}>Upload Video</span>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textAlign: "center" }}>Analyze a recorded video clip</span>
            </button>
          </BorderGlow>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Header controls */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: inputType === "webcam" ? "var(--accent)" : "#3b82f6" }}>
          <Activity size={20} />
          <span style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em" }}>
            {inputType === "webcam" ? "Live Monitor" : "Video Analysis"}
          </span>
        </div>
        
        <button
          onClick={() => {
            stopWebcam();
            setInputType(null);
            setTimelineData([]);
            setVideoUrl(null);
          }}
          style={{
            background: "var(--surface)", border: "1px solid var(--border)",
            color: "var(--text)", padding: "0.5rem 1rem", fontSize: "0.85rem", fontWeight: 500,
            cursor: "pointer", borderRadius: "20px", boxShadow: "var(--shadow-sm)"
          }}
        >
          Change Source
        </button>
      </div>

      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--red)", fontSize: "0.85rem", padding: "0.75rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--red-dim)", background: "var(--red-dim)" }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Media Area */}
      <BorderGlow borderRadius={16} glowColor={inputType === "webcam" ? "var(--accent)" : "#3b82f6"}>
        <div className="modern-card" style={{ padding: "1.25rem", width: "100%" }}>
          {inputType === "webcam" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ position: "relative", width: "100%", aspectRatio: "16/9", background: "var(--bg)", overflow: "hidden", borderRadius: "var(--radius)" }}>
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  style={{ width: "100%", height: "100%", objectFit: "cover", opacity: isWebcamActive ? 1 : 0 }} 
                />
                <canvas ref={canvasRef} style={{ display: "none" }} />
                
                {!isWebcamActive && (
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
                    Initializing camera...
                  </div>
                )}
                
                {isMonitoring && (
                  <div style={{ position: "absolute", top: 10, right: 10, display: "flex", alignItems: "center", gap: "0.4rem", background: "rgba(0,0,0,0.6)", padding: "0.2rem 0.6rem", borderRadius: "20px" }}>
                    <span className="pulse-dot" style={{ width: 8, height: 8, background: "var(--red)", borderRadius: "50%" }} />
                    <span style={{ fontSize: "0.75rem", color: "#fff", fontWeight: 600 }}>Monitoring</span>
                  </div>
                )}
              </div>
              
              <div style={{ display: "flex", justifyContent: "center" }}>
                {!isMonitoring ? (
                  <button
                    onClick={startMonitoring}
                    disabled={!isWebcamActive}
                    style={{
                      display: "flex", alignItems: "center", gap: "0.5rem",
                      background: "var(--accent-dim)", color: "var(--accent)", border: "1px solid var(--accent)", borderRadius: "50px",
                      padding: "0.75rem 2rem", fontSize: "0.95rem", fontWeight: 600,
                      cursor: isWebcamActive ? "pointer" : "not-allowed"
                    }}
                  >
                    <Activity size={18} /> Start Tracking
                  </button>
                ) : (
                  <button
                    onClick={stopMonitoring}
                    style={{
                      display: "flex", alignItems: "center", gap: "0.5rem",
                      background: "var(--red-dim)", color: "var(--red)", border: "1px solid var(--red)", borderRadius: "50px",
                      padding: "0.75rem 2rem", fontSize: "0.95rem", fontWeight: 600,
                      cursor: "pointer"
                    }}
                  >
                    <Square size={18} /> Stop Tracking
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {!videoUrl ? (
                <label style={{
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                  gap: "1rem", height: 200, border: "2px dashed var(--border)", cursor: "pointer",
                  background: "var(--surface)", borderRadius: "var(--radius)"
                }}>
                  <Video size={32} color="#3b82f6" />
                  <span style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>Click to upload video (MP4/WebM)</span>
                  <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleFileUpload} style={{ display: "none" }} />
                </label>
              ) : (
                <div style={{ width: "100%", aspectRatio: "16/9", background: "var(--bg)", borderRadius: "var(--radius)", overflow: "hidden" }}>
                  <video src={videoUrl} controls style={{ width: "100%", height: "100%" }} />
                </div>
              )}
              
              {isProcessingVideo && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem", padding: "1rem", color: "#3b82f6" }}>
                  <div className="pulse-dot" style={{ width: 10, height: 10, background: "#3b82f6", borderRadius: "50%" }} />
                  <span style={{ fontSize: "1.1rem", fontWeight: 600 }}>Analyzing Frames...</span>
                </div>
              )}
            </div>
          )}
        </div>
      </BorderGlow>

      {/* Timeline Chart */}
      <AnimatePresence>
        {timelineData.length > 0 && (
          <TimelineChart data={timelineData} />
        )}
      </AnimatePresence>
    </div>
  );
}
