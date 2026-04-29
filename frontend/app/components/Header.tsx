"use client";

import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { checkHealth } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { ModeToggle } from "./ModeToggle";
import {
  Navbar,
  NavBody,
  NavItems,
  MobileNav,
  NavbarButton,
  MobileNavHeader,
  MobileNavToggle,
  MobileNavMenu,
} from "../../components/ui/resizable-navbar";

interface HealthState {
  ok: boolean;
  imageModel: boolean;
  audioReady: boolean;
}

const PetScanLogo = () => (
  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginRight: "1rem", flexShrink: 0 }}>
    <img src="/logo.png" alt="PetScan Logo" style={{ width: 32, height: 32, objectFit: "contain" }} />
    <span style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em" }}>PetScan</span>
  </div>
);

export default function Header() {
  const { user, logout } = useAuth();
  const [health, setHealth] = useState<HealthState | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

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

  const navItems = [
    { name: "Scans", link: "#" },
    { name: "FAQ", link: "#" }
  ];

  return (
    <Navbar className="!top-2">
      {/* Desktop Navigation */}
      <NavBody className="max-w-[900px]">
        <PetScanLogo />
        
        <NavItems items={navItems} />
        
        <div className="flex items-center gap-3 flex-shrink-0 ml-auto">
          <ModeToggle />

          {user ? (
            <NavbarButton variant="secondary" onClick={() => logout()} className="!px-3 !py-1.5 h-auto">
               <div className="flex items-center gap-2">
                 <LogOut size={12} /> <span className="text-[12px]">Logout</span>
               </div>
            </NavbarButton>
          ) : (
            <NavbarButton variant="primary" className="!px-3 !py-1.5 h-auto text-[12px]">Login</NavbarButton>
          )}
        </div>
      </NavBody>

      {/* Mobile Navigation */}
      <MobileNav>
        <MobileNavHeader>
          <PetScanLogo />
          <MobileNavToggle
            isOpen={isMobileMenuOpen}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          />
        </MobileNavHeader>

        <MobileNavMenu
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
        >
          {navItems.map((item, idx) => (
            <a
              key={`mobile-link-${idx}`}
              href={item.link}
              onClick={() => setIsMobileMenuOpen(false)}
              className="relative text-neutral-600 dark:text-neutral-300"
            >
              <span className="block">{item.name}</span>
            </a>
          ))}
          <div className="flex w-full flex-col gap-4 mt-4">
             {user ? (
                <NavbarButton
                  onClick={() => { setIsMobileMenuOpen(false); logout(); }}
                  variant="primary"
                  className="w-full"
                >
                  <div className="flex justify-center items-center gap-2">
                    <LogOut size={16} /> Sign Out
                  </div>
                </NavbarButton>
             ) : (
                <NavbarButton
                  onClick={() => setIsMobileMenuOpen(false)}
                  variant="primary"
                  className="w-full"
                >
                  Login
                </NavbarButton>
             )}
          </div>
        </MobileNavMenu>
      </MobileNav>
    </Navbar>
  );
}
