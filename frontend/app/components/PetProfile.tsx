// === frontend/app/components/PetProfile.tsx ===
// Full multi-profile manager: grid of cards, photo upload, add/edit/delete
"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PawPrint, Plus, Edit3, Trash2, Check, X, Camera } from "lucide-react";
import { useProfiles, SPECIES_META, type PetProfile, type Species } from "../context/ProfilesContext";

const SPECIES_LIST = Object.entries(SPECIES_META) as [Species, { emoji: string; label: string }][];

interface FormState {
  name: string;
  species: Species;
  breed: string;
  age: string;
  photoDataUrl: string;
}

const blank: FormState = { name: "", species: "dog", breed: "", age: "", photoDataUrl: "" };

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const reader = new FileReader();
    reader.onload = () => res(reader.result as string);
    reader.onerror = rej;
    reader.readAsDataURL(file);
  });
}

function ProfileForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: FormState;
  onSave: (f: FormState) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FormState>(initial ?? blank);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = (k: keyof FormState, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { alert("Photo must be under 2 MB."); return; }
    const b64 = await readFileAsBase64(file);
    set("photoDataUrl", b64);
  };

  const inp: React.CSSProperties = {
    background: "var(--bg)", border: "1px solid var(--border)",
    color: "var(--text)", padding: "0.55rem 0.85rem",
    fontSize: "0.83rem", fontFamily: "inherit", outline: "none", width: "100%",
  };

  const lbl: React.CSSProperties = {
    fontSize: "0.8rem", color: "var(--text)", fontWeight: 600,
    display: "block", marginBottom: "0.4rem",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
      className="modern-card"
      style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}
    >
      {/* Photo */}
      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        <div
          onClick={() => fileRef.current?.click()}
          style={{
            width: 72, height: 72, flexShrink: 0, cursor: "pointer",
            background: "var(--bg)", border: "1px dashed var(--border)",
            display: "flex", flexDirection: "column", alignItems: "center",
            justifyContent: "center", overflow: "hidden", position: "relative",
          }}
        >
          {form.photoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.photoDataUrl} alt="pet" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <>
              <Camera size={20} color="var(--text-muted)" />
              <span style={{ fontSize: "0.6rem", color: "var(--text-muted)", marginTop: 4 }}>ADD PHOTO</span>
            </>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handlePhoto} />
        <div style={{ flex: 1 }}>
          <label style={lbl}>Pet Name *</label>
          <input
            id="form-pet-name"
            style={inp}
            placeholder="e.g. Buddy"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
            onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
          />
        </div>
      </div>

      {/* Species */}
      <div>
        <label style={lbl}>Species</label>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {SPECIES_LIST.map(([sp, meta]) => (
            <button
              key={sp}
              id={`species-btn-${sp}`}
              type="button"
              onClick={() => set("species", sp)}
              style={{
                padding: "0.4rem 0.8rem", fontSize: "0.85rem", fontWeight: 500, borderRadius: "20px",
                background: form.species === sp ? "var(--accent-dim)" : "transparent",
                border: `1px solid ${form.species === sp ? "var(--accent)" : "var(--border)"}`,
                color: form.species === sp ? "var(--accent)" : "var(--text-muted)",
                cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s"
              }}
            >
              {meta.emoji} {meta.label}
            </button>
          ))}
        </div>
      </div>

      {/* Breed + Age */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
        <div>
          <label style={lbl}>Breed</label>
          <input
            id="form-pet-breed"
            style={inp}
            placeholder="e.g. Labrador"
            value={form.breed}
            onChange={(e) => set("breed", e.target.value)}
            onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
            onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
          />
        </div>
        <div>
          <label style={lbl}>Age</label>
          <input
            id="form-pet-age"
            style={inp}
            placeholder="e.g. 3 years"
            value={form.age}
            onChange={(e) => set("age", e.target.value)}
            onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
            onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
          />
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: "0.6rem" }}>
        <button
          id="save-profile-btn"
          type="button"
          disabled={!form.name.trim()}
          onClick={() => onSave(form)}
          style={{
            display: "flex", alignItems: "center", gap: "0.4rem",
            background: form.name.trim() ? "var(--accent)" : "var(--surface)",
            color: form.name.trim() ? "#fff" : "var(--text-muted)",
            border: "none", padding: "0.6rem 1.25rem", borderRadius: "20px",
            fontWeight: 600, fontSize: "0.85rem",
            cursor: form.name.trim() ? "pointer" : "not-allowed",
            fontFamily: "inherit", transition: "all 0.2s"
          }}
        >
          <Check size={16} /> Save
        </button>
        <button
          id="cancel-profile-btn"
          type="button"
          onClick={onCancel}
          style={{
            display: "flex", alignItems: "center", gap: "0.4rem",
            background: "transparent", border: "1px solid var(--border)", borderRadius: "20px",
            color: "var(--text-muted)", padding: "0.6rem 1.25rem",
            fontSize: "0.85rem", fontWeight: 500,
            cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s"
          }}
        >
          <X size={16} /> Cancel
        </button>
      </div>
    </motion.div>
  );
}

function ProfileCard({ profile, onEdit, onDelete }: { profile: PetProfile; onEdit: () => void; onDelete: () => void }) {
  const { activeId, setActiveId } = useProfiles();
  const isActive = activeId === profile.id;
  const meta = SPECIES_META[profile.species];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileHover={{ borderColor: "var(--accent)" } as never}
      className="modern-card"
      style={{
        border: `1px solid ${isActive ? "var(--accent)" : "transparent"}`,
        overflow: "hidden",
        position: "relative",
        cursor: "pointer",
      }}
      onClick={() => setActiveId(isActive ? null : profile.id)}
    >
      {/* Active badge */}
      {isActive && (
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0,
          height: 2, background: "var(--accent)",
        }} />
      )}

      {/* Photo / Emoji */}
      <div style={{ height: 100, background: "var(--bg)", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {profile.photoDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.photoDataUrl} alt={profile.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <span style={{ fontSize: "3rem" }}>{meta.emoji}</span>
        )}
      </div>

      {/* Info */}
      <div style={{ padding: "0.75rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <p style={{ fontWeight: 700, fontSize: "0.92rem", color: isActive ? "var(--accent)" : "var(--text)" }}>
              {profile.name}
            </p>
            <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
              {meta.label}
              {profile.breed && ` · ${profile.breed}`}
              {profile.age && ` · ${profile.age}`}
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.3rem" }}>
            <button
              id={`edit-profile-${profile.id}`}
              onClick={(e) => { e.stopPropagation(); onEdit(); }}
              style={{ background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer", padding: "2px" }}
            >
              <Edit3 size={13} />
            </button>
            <button
              id={`delete-profile-${profile.id}`}
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              style={{ background: "transparent", border: "none", color: "var(--red)", cursor: "pointer", padding: "2px" }}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
        {isActive && (
          <span style={{ display: "inline-block", marginTop: "0.4rem", fontSize: "0.62rem", letterSpacing: "0.08em", color: "var(--accent)", background: "var(--accent-dim)", padding: "0.1rem 0.4rem" }}>
            ACTIVE
          </span>
        )}
      </div>
    </motion.div>
  );
}

export default function PetProfileManager() {
  const { profiles, addProfile, updateProfile, deleteProfile } = useProfiles();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleAdd = (form: FormState) => {
    addProfile(form);
    setAdding(false);
  };

  const handleEdit = (id: string, form: FormState) => {
    updateProfile(id, form);
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    deleteProfile(id);
    setConfirmDeleteId(null);
  };

  return (
    <section id="pet-profiles">
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem" }}>
        <PawPrint size={20} color="var(--accent)" />
        <span style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em" }}>My Pets</span>
        <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginLeft: "0.25rem", fontWeight: 500 }}>
          {profiles.length > 0 ? `${profiles.length} profile${profiles.length !== 1 ? "s" : ""} · click to select active` : ""}
        </span>
        {!adding && (
          <button
            id="add-new-pet-btn"
            onClick={() => setAdding(true)}
            style={{
              marginLeft: "auto", display: "flex", alignItems: "center", gap: "0.35rem",
              background: "var(--accent-dim)", border: "1px solid var(--accent)", borderRadius: "20px",
              color: "var(--accent)", padding: "0.4rem 1rem",
              fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", transition: "all 0.2s"
            }}
          >
            <Plus size={16} /> Add Pet
          </button>
        )}
      </div>

      <AnimatePresence>
        {adding && (
          <motion.div key="add-form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ marginBottom: "1.25rem" }}>
            <ProfileForm onSave={handleAdd} onCancel={() => setAdding(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      {profiles.length === 0 && !adding ? (
        <div style={{ background: "var(--surface)", border: "2px dashed var(--border)", borderRadius: "var(--radius)", padding: "3rem 2rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.95rem" }}>
          No pet profiles yet. Click <strong style={{ color: "var(--text)" }}>Add Pet</strong> to create one.
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))", gap: "1rem" }}>
          <AnimatePresence>
            {profiles.map((profile) =>
              editingId === profile.id ? (
                <motion.div key={`edit-${profile.id}`} style={{ gridColumn: "1 / -1" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <ProfileForm
                    initial={{ name: profile.name, species: profile.species, breed: profile.breed, age: profile.age, photoDataUrl: profile.photoDataUrl }}
                    onSave={(f) => handleEdit(profile.id, f)}
                    onCancel={() => setEditingId(null)}
                  />
                </motion.div>
              ) : (
                <div key={profile.id}>
                  <ProfileCard
                    profile={profile}
                    onEdit={() => setEditingId(profile.id)}
                    onDelete={() => setConfirmDeleteId(profile.id)}
                  />
                  {/* Confirm delete */}
                  <AnimatePresence>
                    {confirmDeleteId === profile.id && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                        style={{ background: "var(--bg)", border: "1px solid var(--red)", padding: "0.6rem 0.75rem", fontSize: "0.78rem", color: "var(--text-muted)" }}
                      >
                        Delete <strong style={{ color: "var(--text)" }}>{profile.name}</strong>?
                        <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.75rem" }}>
                          <button id={`confirm-delete-${profile.id}`} onClick={() => handleDelete(profile.id)} style={{ background: "var(--red)", border: "none", borderRadius: "12px", color: "#fff", padding: "0.4rem 1rem", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Yes</button>
                          <button id={`cancel-delete-${profile.id}`} onClick={() => setConfirmDeleteId(null)} style={{ background: "transparent", border: "1px solid var(--border)", borderRadius: "12px", color: "var(--text-muted)", padding: "0.4rem 1rem", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>No</button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            )}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
