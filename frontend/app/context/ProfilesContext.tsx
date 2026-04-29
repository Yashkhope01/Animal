// === frontend/app/context/ProfilesContext.tsx ===
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from "react";

export type Species = "dog" | "cat" | "bird" | "rabbit" | "other";

export interface PetProfile {
  id: string;
  name: string;
  species: Species;
  breed: string;
  age: string;
  photoDataUrl: string; // base64 or ""
  createdAt: string;
}

interface ProfilesState {
  profiles: PetProfile[];
  activeId: string | null; // currently selected profile for scanning
  setActiveId: (id: string | null) => void;
  addProfile: (p: Omit<PetProfile, "id" | "createdAt">) => PetProfile;
  updateProfile: (id: string, updates: Partial<Omit<PetProfile, "id" | "createdAt">>) => void;
  deleteProfile: (id: string) => void;
  getProfile: (id: string) => PetProfile | undefined;
  activeProfile: PetProfile | null;
}

const ProfilesContext = createContext<ProfilesState>({
  profiles: [],
  activeId: null,
  setActiveId: () => {},
  addProfile: () => ({ id: "", name: "", species: "dog", breed: "", age: "", photoDataUrl: "", createdAt: "" }),
  updateProfile: () => {},
  deleteProfile: () => {},
  getProfile: () => undefined,
  activeProfile: null,
});

const PROFILES_KEY = "pet_profiles_v2";
const ACTIVE_KEY   = "pet_active_profile_id";

export function ProfilesProvider({ children }: { children: ReactNode }) {
  const [profiles, setProfiles] = useState<PetProfile[]>([]);
  const [activeId, _setActiveId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PROFILES_KEY);
      if (raw) setProfiles(JSON.parse(raw));
      const aid = localStorage.getItem(ACTIVE_KEY);
      if (aid) _setActiveId(aid);
    } catch { /* noop */ }
    setHydrated(true);
  }, []);

  const persist = useCallback((list: PetProfile[]) => {
    setProfiles(list);
    try { localStorage.setItem(PROFILES_KEY, JSON.stringify(list)); } catch { /* noop */ }
  }, []);

  const setActiveId = useCallback((id: string | null) => {
    _setActiveId(id);
    try {
      if (id) localStorage.setItem(ACTIVE_KEY, id);
      else localStorage.removeItem(ACTIVE_KEY);
    } catch { /* noop */ }
  }, []);

  const addProfile = useCallback((p: Omit<PetProfile, "id" | "createdAt">): PetProfile => {
    const newProfile: PetProfile = {
      ...p,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    persist([...profiles, newProfile]);
    return newProfile;
  }, [profiles, persist]);

  const updateProfile = useCallback((id: string, updates: Partial<Omit<PetProfile, "id" | "createdAt">>) => {
    persist(profiles.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  }, [profiles, persist]);

  const deleteProfile = useCallback((id: string) => {
    persist(profiles.filter((p) => p.id !== id));
    if (activeId === id) setActiveId(null);
  }, [profiles, persist, activeId, setActiveId]);

  const getProfile = useCallback((id: string) => profiles.find((p) => p.id === id), [profiles]);

  const activeProfile = profiles.find((p) => p.id === activeId) ?? null;

  if (!hydrated) return null; // avoid SSR mismatch

  return (
    <ProfilesContext.Provider value={{ profiles, activeId, setActiveId, addProfile, updateProfile, deleteProfile, getProfile, activeProfile }}>
      {children}
    </ProfilesContext.Provider>
  );
}

export function useProfiles() {
  return useContext(ProfilesContext);
}

export const SPECIES_META: Record<Species, { emoji: string; label: string }> = {
  dog:    { emoji: "🐶", label: "Dog" },
  cat:    { emoji: "🐱", label: "Cat" },
  bird:   { emoji: "🐦", label: "Bird" },
  rabbit: { emoji: "🐰", label: "Rabbit" },
  other:  { emoji: "🐾", label: "Other" },
};
