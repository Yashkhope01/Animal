// === frontend/app/components/VetSection.tsx ===
"use client";

import { motion } from "framer-motion";
import { Phone, MapPin, Clock } from "lucide-react";

interface VetClinic {
  id: string;
  name: string;
  area: string;
  address: string;
  hours: string;
  phone: string;
  speciality?: string;
}

const VETS: VetClinic[] = [
  {
    id: "petcare-nagpur",
    name: "PetCare Animal Hospital",
    area: "Dharampeth",
    address: "Near Ram Nagar Square, Dharampeth, Nagpur — 440010",
    hours: "24/7",
    phone: "+91-98230-11111",
    speciality: "Emergency & Surgery",
  },
  {
    id: "pawsome-nagpur",
    name: "Pawsome Pet Clinic",
    area: "Manish Nagar",
    address: "Opp. Manish Nagar Police Station, Nagpur — 440015",
    hours: "24/7",
    phone: "+91-98230-22222",
    speciality: "General & Vaccination",
  },
  {
    id: "animal-care-sitabuldi",
    name: "Animal Care Hospital",
    area: "Sitabuldi",
    address: "Near Empress Mall, Sitabuldi, Nagpur — 440012",
    hours: "24/7",
    phone: "+91-98230-33333",
    speciality: "Orthopedics & Dental",
  },
  {
    id: "vivek-wardha",
    name: "Dr. Vivek's Pet Clinic",
    area: "Wardha Road",
    address: "Trimurti Nagar, Wardha Road, Nagpur — 440022",
    hours: "24/7",
    phone: "+91-98230-44444",
    speciality: "Dermatology & Nutrition",
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.3 },
  }),
};

export default function VetSection() {
  return (
    <section id="vet-section">
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
        <span className="pulse-dot" style={{ display: "inline-block", width: 10, height: 10, borderRadius: "50%", background: "var(--red)" }} />
        <span style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--red)", letterSpacing: "-0.02em" }}>
          Emergency Vets: Nagpur
        </span>
      </div>
      <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "1.5rem" }}>
        24/7 veterinary emergency services in Nagpur — tap SOS Call for instant connect.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1rem" }}>
        {VETS.map((vet, i) => (
          <motion.div
            key={vet.id} custom={i} variants={cardVariants}
            initial="hidden" whileInView="visible" viewport={{ once: true }}
            whileHover={{ borderColor: "var(--red)" } as never}
            className="modern-card"
            style={{ border: "1px solid transparent", padding: "1.5rem", display: "flex", flexDirection: "column", gap: "0.8rem", transition: "border-color 0.2s" }}
          >
            <div>
              <p style={{ fontWeight: 700, fontSize: "1rem", color: "var(--text)", marginBottom: "0.2rem" }}>{vet.name}</p>
              {vet.speciality && (
                <span style={{ fontSize: "0.75rem", color: "var(--accent)", fontWeight: 600 }}>
                  {vet.speciality}
                </span>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem" }}>
                <MapPin size={14} color="var(--text-muted)" style={{ marginTop: 2, flexShrink: 0 }} />
                <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: 1.4 }}>{vet.address}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Clock size={14} color="var(--accent)" />
                <span style={{ fontSize: "0.8rem", color: "var(--accent)", fontWeight: 600 }}>{vet.hours}</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", background: "var(--bg)", borderRadius: "12px", padding: "0.2rem 0.6rem" }}>{vet.area}</span>
            </div>

            <a
              id={`sos-${vet.id}`}
              href={`tel:${vet.phone.replace(/[^+\d]/g, "")}`}
              style={{
                marginTop: "0.5rem", display: "inline-flex", alignItems: "center", gap: "0.45rem",
                background: "var(--red)", color: "#fff", padding: "0.6rem 1.25rem", borderRadius: "20px",
                fontSize: "0.85rem", fontWeight: 600,
                textDecoration: "none", alignSelf: "flex-start", transition: "all 0.2s"
              }}
            >
              <Phone size={14} /> SOS Call
            </a>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
