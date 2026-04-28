// === frontend/app/components/Header.tsx ===
"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LogOut, User } from "lucide-react";
import { checkHealth } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from "./ui/menubar";
import { ModeToggle } from "./ModeToggle";

interface HealthState {
  ok: boolean;
  imageModel: boolean;
  audioReady: boolean;
}

export default function Header() {
  const { user, logout } = useAuth();
  const [health, setHealth] = useState<HealthState | null>(null);
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const ping = async () => {
      const h = await checkHealth();
      if (!cancelled) setHealth(h);
    };
    ping();
    const id = setInterval(ping, 10_000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  const dotColor =
    health === null ? "var(--text-muted)" : health.ok ? "var(--accent)" : "var(--red)";
  const statusLabel =
    health === null ? "CHECKING" : health.ok ? "BACKEND OK" : "OFFLINE";

  return (
    <header
      id="main-header"
      style={{
        position: "sticky", top: 0, zIndex: 100,
        backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)",
        background: "var(--header-bg)", borderBottom: "1px solid var(--border)",
        padding: "0 2rem", height: 56,
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}
    >
      {/* Logo and Menubar */}
      <div style={{ display: "flex", alignItems: "center", gap: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <div style={{ width: 28, height: 28, background: "var(--accent)", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ color: "#fff", fontWeight: "bold", fontSize: "1rem" }}>P</span>
          </div>
          <span style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em" }}>PetScan</span>
        </div>

        <Menubar className="border-none bg-transparent shadow-none hidden md:flex">
          <MenubarMenu>
            <MenubarTrigger className="cursor-pointer">File</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>
                New Scan <MenubarShortcut>⌘T</MenubarShortcut>
              </MenubarItem>
              <MenubarItem>
                Open Photo... <MenubarShortcut>⌘O</MenubarShortcut>
              </MenubarItem>
              <MenubarSeparator />
              <MenubarItem>Print Report</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger className="cursor-pointer">View</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>Toggle Dashboard</MenubarItem>
              <MenubarItem>Show Recent Scans</MenubarItem>
              <MenubarSeparator />
              <MenubarItem>Toggle Fullscreen</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger className="cursor-pointer">Help</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>View FAQ</MenubarItem>
              <MenubarItem>Contact Vet</MenubarItem>
              <MenubarSeparator />
              <MenubarItem>About PetScan</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      </div>

      {/* Right */}
      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        {/* Capability badges */}
        {health?.ok && (
          <div style={{ display: "flex", gap: "0.4rem" }}>
            {[
              { label: "Image", active: health.imageModel, color: "var(--accent)" },
              { label: "Audio", active: health.audioReady, color: "var(--purple)" },
            ].map(({ label: bl, active, color }) => (
              <span key={bl} style={{ fontSize: "0.75rem", fontWeight: 500, padding: "0.2rem 0.6rem", borderRadius: "12px", background: active ? "var(--accent-dim)" : "transparent", border: `1px solid ${active ? "transparent" : "var(--border)"}`, color: active ? color : "var(--text-muted)" }}>
                {bl}
              </span>
            ))}
          </div>
        )}

        {/* Backend status */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <span className={health?.ok ? "pulse-dot" : ""} style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: dotColor }} />
          <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", letterSpacing: "0.06em" }}>{statusLabel}</span>
        </div>

        {/* Version */}
        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 500, background: "var(--bg)", borderRadius: "12px", padding: "0.2rem 0.6rem" }}>v1.0.0</span>

        {/* Mode Toggle */}
        <ModeToggle />

        {/* User menu */}
        {user && (
          <div style={{ position: "relative" }}>
            <button
              id="user-menu-toggle"
              onClick={() => setShowMenu((p) => !p)}
              style={{
                background: "var(--accent)", border: "none", borderRadius: "20px",
                color: "#fff", padding: "0.4rem 1rem",
                fontSize: "0.85rem", fontWeight: 600,
                cursor: "pointer", fontFamily: "inherit", transition: "background 0.2s"
              }}
            >
              <User size={13} />
              {user.name.split(" ")[0]}
            </button>

            <AnimatePresence>
              {showMenu && (
                <motion.div
                  key="menu"
                  initial={{ opacity: 0, y: -4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  style={{
                    position: "absolute", right: 0, top: "calc(100% + 8px)",
                    background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", boxShadow: "var(--shadow-md)",
                    minWidth: 200, zIndex: 200, padding: "0.5rem 0", overflow: "hidden"
                  }}
                >
                  <div style={{ padding: "0.6rem 1rem", borderBottom: "1px solid var(--border)" }}>
                    <p style={{ fontSize: "0.82rem", color: "var(--text)", fontWeight: 600 }}>{user.name}</p>
                    <p style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{user.email}</p>
                  </div>
                  <button
                    id="logout-button"
                    onClick={() => { logout(); setShowMenu(false); }}
                    style={{
                      width: "100%", display: "flex", alignItems: "center", gap: "0.5rem",
                      padding: "0.7rem 1rem", background: "transparent", border: "none",
                      color: "var(--red)", fontSize: "0.85rem", fontWeight: 500,
                      cursor: "pointer", fontFamily: "inherit", transition: "background 0.2s"
                    }}
                  >
                    <LogOut size={13} /> Sign Out
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Backdrop to close menu */}
            {showMenu && (
              <div style={{ position: "fixed", inset: 0, zIndex: 199 }} onClick={() => setShowMenu(false)} />
            )}
          </div>
        )}
      </div>
    </header>
  );
}
