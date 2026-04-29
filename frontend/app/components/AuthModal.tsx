// === frontend/app/components/AuthModal.tsx ===
"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, User, Mail, Lock, ArrowRight, CheckCircle, AlertCircle, PawPrint } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const BASE_URL = "http://127.0.0.1:5000";

type AuthTab = "signup" | "login";

interface FieldProps {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  icon: React.ReactNode;
  rightEl?: React.ReactNode;
  autoComplete?: string;
}

function Field({ id, label, type, value, onChange, placeholder, icon, rightEl, autoComplete }: FieldProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
      <label htmlFor={id} style={{ fontSize: "0.8rem", color: "var(--text)", fontWeight: 600 }}>
        {label}
      </label>
      <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
        <span style={{ position: "absolute", left: 12, color: "var(--text-muted)", display: "flex" }}>{icon}</span>
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          style={{
            width: "100%", padding: "0.75rem 2.75rem", borderRadius: "var(--radius-sm)",
            background: "var(--bg)", border: "1px solid var(--border)",
            color: "var(--text)", fontSize: "0.95rem",
            fontFamily: "inherit", outline: "none",
            transition: "all 0.2s",
          }}
          onFocus={(e) => { e.target.style.borderColor = "var(--accent)"; e.target.style.boxShadow = "0 0 0 2px var(--accent-dim)"; }}
          onBlur={(e) => { e.target.style.borderColor = "var(--border)"; e.target.style.boxShadow = "none"; }}
        />
        {rightEl && (
          <span style={{ position: "absolute", right: 12, display: "flex", color: "var(--text-muted)", cursor: "pointer" }}>
            {rightEl}
          </span>
        )}
      </div>
    </div>
  );
}

export default function AuthModal() {
  const { login } = useAuth();
  const [tab, setTab] = useState<AuthTab>("signup");

  // Signup state
  const [suName,     setSuName]     = useState("");
  const [suEmail,    setSuEmail]    = useState("");
  const [suPassword, setSuPassword] = useState("");
  const [suConfirm,  setSuConfirm]  = useState("");
  const [suShowPw,   setSuShowPw]   = useState(false);
  const [suLoading,  setSuLoading]  = useState(false);
  const [suError,    setSuError]    = useState("");
  const [suSuccess,  setSuSuccess]  = useState("");

  // Login state
  const [liEmail,    setLiEmail]    = useState("");
  const [liPassword, setLiPassword] = useState("");
  const [liShowPw,   setLiShowPw]   = useState(false);
  const [liLoading,  setLiLoading]  = useState(false);
  const [liError,    setLiError]    = useState("");

  // ── Sign Up ──────────────────────────────────────────────────────────────────
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuError(""); setSuSuccess("");

    if (suPassword !== suConfirm) { setSuError("Passwords do not match."); return; }
    if (suPassword.length < 6)    { setSuError("Password must be at least 6 characters."); return; }

    setSuLoading(true);
    try {
      const res  = await fetch(`${BASE_URL}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: suName, email: suEmail, password: suPassword }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setSuSuccess("Account created! Switching you to login...");
      // Pre-fill login form
      setLiEmail(suEmail);
      setTimeout(() => {
        setTab("login");
        setSuSuccess("");
      }, 1800);
    } catch (err) {
      setSuError(err instanceof Error ? err.message : "Signup failed.");
    } finally {
      setSuLoading(false);
    }
  };

  // ── Login ────────────────────────────────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLiError("");
    setLiLoading(true);
    try {
      const res  = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: liEmail, password: liPassword }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      login(data.token, data.user);
    } catch (err) {
      setLiError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLiLoading(false);
    }
  };

  const tabBtn = (t: AuthTab, label: string) => (
    <button
      id={`auth-tab-${t}`}
      onClick={() => setTab(t)}
      style={{
        flex: 1, padding: "1rem", background: "transparent", border: "none",
        borderBottom: `2px solid ${tab === t ? "var(--accent)" : "transparent"}`,
        color: tab === t ? "var(--accent)" : "var(--text-muted)",
        fontSize: "0.95rem", fontWeight: tab === t ? 600 : 500,
        cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s",
      }}
    >
      {label}
    </button>
  );

  const submitBtn = (label: string, loading: boolean) => (
    <motion.button
      type="submit"
      disabled={loading}
      whileHover={!loading ? { scale: 1.01 } : {}}
      whileTap={!loading ? { scale: 0.99 } : {}}
      style={{
        width: "100%", padding: "0.8rem", borderRadius: "20px",
        background: loading ? "var(--border)" : "var(--accent)",
        color: loading ? "var(--text-muted)" : "#fff",
        border: "none", fontWeight: 600, fontSize: "0.95rem",
        display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
        cursor: loading ? "not-allowed" : "pointer",
        fontFamily: "inherit", transition: "all 0.2s",
      }}
    >
      {loading ? "Processing..." : <>{label} <ArrowRight size={16} /></>}
    </motion.button>
  );

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 200,
        background: "rgba(0,0,0,0.92)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "1rem",
        backdropFilter: "blur(8px)",
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        style={{ width: "100%", maxWidth: 420 }}
      >
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
            <PawPrint size={28} color="var(--accent)" />
            <span style={{ fontSize: "2.4rem", fontWeight: 800, color: "var(--accent)", letterSpacing: "-0.04em" }}>PetScan</span>
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", fontWeight: 500 }}>
            AI-powered pet emotion recognition
          </p>
        </div>

        {/* Card */}
        <div className="modern-card" style={{ padding: 0, overflow: "hidden" }}>
          {/* Tab bar */}
          <div style={{ display: "flex", borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
            {tabBtn("signup", "Create Account")}
            {tabBtn("login", "Sign In")}
          </div>

          {/* Forms */}
          <div style={{ padding: "1.75rem" }}>
            <AnimatePresence mode="wait">

              {/* ── SIGN UP ── */}
              {tab === "signup" && (
                <motion.form
                  key="signup"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleSignup}
                  style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
                >
                  <Field id="su-name" label="Full Name" type="text" value={suName}
                    onChange={setSuName} placeholder="Yash Khope" icon={<User size={14} />}
                    autoComplete="name" />

                  <Field id="su-email" label="Email Address" type="email" value={suEmail}
                    onChange={setSuEmail} placeholder="you@example.com" icon={<Mail size={14} />}
                    autoComplete="email" />

                  <Field id="su-password" label="Password" type={suShowPw ? "text" : "password"}
                    value={suPassword} onChange={setSuPassword} placeholder="Min. 6 characters"
                    icon={<Lock size={14} />} autoComplete="new-password"
                    rightEl={
                      <span onClick={() => setSuShowPw((p) => !p)}>
                        {suShowPw ? <EyeOff size={14} /> : <Eye size={14} />}
                      </span>
                    }
                  />

                  <Field id="su-confirm" label="Confirm Password" type={suShowPw ? "text" : "password"}
                    value={suConfirm} onChange={setSuConfirm} placeholder="Repeat password"
                    icon={<Lock size={14} />} autoComplete="new-password" />

                  {suError && (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--red)", fontSize: "0.85rem", padding: "0.75rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--red-dim)", background: "var(--red-dim)" }}>
                      <AlertCircle size={14} /> {suError}
                    </div>
                  )}

                  {suSuccess && (
                    <motion.div
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--accent)", fontSize: "0.85rem", padding: "0.75rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--accent)", background: "var(--accent-dim)" }}
                    >
                      <CheckCircle size={14} /> {suSuccess}
                    </motion.div>
                  )}

                  {submitBtn("CREATE ACCOUNT", suLoading)}

                  <p style={{ textAlign: "center", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                    Already have an account?{" "}
                    <button type="button" onClick={() => setTab("login")}
                      style={{ background: "none", border: "none", color: "var(--accent)", fontWeight: 600, cursor: "pointer", fontSize: "inherit", fontFamily: "inherit" }}>
                      Sign in →
                    </button>
                  </p>
                </motion.form>
              )}

              {/* ── LOGIN ── */}
              {tab === "login" && (
                <motion.form
                  key="login"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleLogin}
                  style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
                >
                  <Field id="li-email" label="Email Address" type="email" value={liEmail}
                    onChange={setLiEmail} placeholder="you@example.com" icon={<Mail size={14} />}
                    autoComplete="email" />

                  <Field id="li-password" label="Password" type={liShowPw ? "text" : "password"}
                    value={liPassword} onChange={setLiPassword} placeholder="Your password"
                    icon={<Lock size={14} />} autoComplete="current-password"
                    rightEl={
                      <span onClick={() => setLiShowPw((p) => !p)}>
                        {liShowPw ? <EyeOff size={14} /> : <Eye size={14} />}
                      </span>
                    }
                  />

                  {liError && (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--red)", fontSize: "0.85rem", padding: "0.75rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--red-dim)", background: "var(--red-dim)" }}>
                      <AlertCircle size={14} /> {liError}
                    </div>
                  )}

                  {submitBtn("SIGN IN", liLoading)}

                  <p style={{ textAlign: "center", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                    New here?{" "}
                    <button type="button" onClick={() => setTab("signup")}
                      style={{ background: "none", border: "none", color: "var(--accent)", fontWeight: 600, cursor: "pointer", fontSize: "inherit", fontFamily: "inherit" }}>
                      Create an account →
                    </button>
                  </p>
                </motion.form>
              )}

            </AnimatePresence>
          </div>
        </div>

        <p style={{ textAlign: "center", marginTop: "1.25rem", fontSize: "0.8rem", color: "var(--text-muted)" }}>
          Your data stays local. JWT expires in 24 hours.
        </p>
      </motion.div>
    </div>
  );
}
