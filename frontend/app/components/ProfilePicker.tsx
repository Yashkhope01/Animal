// === frontend/app/components/ProfilePicker.tsx ===
"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, PawPrint, X } from "lucide-react";
import { useProfiles, SPECIES_META } from "../context/ProfilesContext";

/**
 * Compact inline profile picker shown at the top of the scanner card.
 * Shows the active pet's avatar + name, with a dropdown to switch.
 */
export default function ProfilePicker() {
  const { profiles, activeId, setActiveId, activeProfile } = useProfiles();
  const [open, setOpen] = useState(false);

  if (profiles.length === 0) return null;

  return (
    <div style={{ position: "relative", marginBottom: "1.25rem" }}>
      {/* Trigger */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
        <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase" }}>
          Scanning for:
        </span>

        <button
          id="profile-picker-trigger"
          onClick={() => setOpen((p) => !p)}
          style={{
            display: "flex", alignItems: "center", gap: "0.5rem",
            background: "var(--bg)", border: "1px solid var(--border)",
            padding: "0.35rem 0.75rem", cursor: "pointer", fontFamily: "inherit",
            transition: "border-color 0.2s",
          }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "var(--accent)")}
          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border)")}
        >
          {/* Avatar */}
          <span style={{ fontSize: "1rem" }}>
            {activeProfile
              ? (activeProfile.photoDataUrl
                  ? <img src={activeProfile.photoDataUrl} alt="" style={{ width: 20, height: 20, objectFit: "cover", borderRadius: "50%", display: "block" }} /> // eslint-disable-line @next/next/no-img-element
                  : SPECIES_META[activeProfile.species].emoji)
              : <PawPrint size={14} color="var(--text-muted)" />
            }
          </span>

          <span style={{ fontSize: "0.82rem", color: activeProfile ? "var(--accent)" : "var(--text-muted)" }}>
            {activeProfile ? activeProfile.name : "No pet selected"}
          </span>

          <motion.span
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: 0.18 }}
            style={{ color: "var(--text-muted)", display: "flex" }}
          >
            <ChevronDown size={14} />
          </motion.span>
        </button>

        {activeProfile && (
          <button
            id="clear-active-profile"
            onClick={() => setActiveId(null)}
            style={{ background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer", display: "flex", padding: 0 }}
            title="Clear selection"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Dropdown */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <div style={{ position: "fixed", inset: 0, zIndex: 49 }} onClick={() => setOpen(false)} />

            <motion.div
              key="dropdown"
              initial={{ opacity: 0, y: -4, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              style={{
                position: "absolute", top: "calc(100% + 6px)", left: 0,
                background: "var(--surface)", border: "1px solid var(--border)",
                zIndex: 50, minWidth: 220, padding: "0.4rem 0",
              }}
            >
              {/* No pet option */}
              <button
                id="pick-no-pet"
                onClick={() => { setActiveId(null); setOpen(false); }}
                style={{
                  width: "100%", display: "flex", alignItems: "center", gap: "0.6rem",
                  padding: "0.55rem 1rem", background: !activeId ? "var(--accent-dim)" : "transparent",
                  border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left",
                }}
              >
                <PawPrint size={15} color="var(--text-muted)" />
                <span style={{ fontSize: "0.83rem", color: "var(--text-muted)" }}>No specific pet</span>
              </button>

              <div style={{ borderTop: "1px solid var(--border)", margin: "0.3rem 0" }} />

              {profiles.map((p) => {
                const meta = SPECIES_META[p.species];
                const isActive = activeId === p.id;
                return (
                  <button
                    key={p.id}
                    id={`pick-profile-${p.id}`}
                    onClick={() => { setActiveId(p.id); setOpen(false); }}
                    style={{
                      width: "100%", display: "flex", alignItems: "center", gap: "0.65rem",
                      padding: "0.55rem 1rem",
                      background: isActive ? "var(--accent-dim)" : "transparent",
                      border: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left",
                    }}
                  >
                    {/* Avatar */}
                    <div style={{ width: 28, height: 28, borderRadius: "50%", overflow: "hidden", flexShrink: 0, background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${isActive ? "var(--accent)" : "var(--border)"}` }}>
                      {p.photoDataUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={p.photoDataUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        : <span style={{ fontSize: "0.9rem" }}>{meta.emoji}</span>
                      }
                    </div>

                    <div>
                      <p style={{ fontSize: "0.83rem", color: isActive ? "var(--accent)" : "var(--text)", fontWeight: isActive ? 600 : 400 }}>{p.name}</p>
                      <p style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                        {meta.label}{p.breed ? ` · ${p.breed}` : ""}{p.age ? ` · ${p.age}` : ""}
                      </p>
                    </div>

                    {isActive && (
                      <span style={{ marginLeft: "auto", fontSize: "0.6rem", color: "var(--accent)", letterSpacing: "0.06em" }}>●</span>
                    )}
                  </button>
                );
              })}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
