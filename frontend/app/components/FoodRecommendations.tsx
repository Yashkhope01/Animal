// === frontend/app/components/FoodRecommendations.tsx ===
"use client";

import { motion } from "framer-motion";
import { ShoppingBag, ExternalLink } from "lucide-react";

interface Product {
  name: string;
  desc: string;
  price: string;
  url: string;
  image: string;
}

const RECOMMENDATIONS: Record<string, Product[]> = {
  Happy: [
    {
      name: "Joyful Jerky Treats",
      desc: "High-energy training treats to keep your happy pet motivated and active.",
      price: "$12.99",
      url: "#",
      image: "/joy.png",
    },
    {
      name: "Vitality Boost Kibble",
      desc: "Nutrient-dense formula to fuel a joyful and vibrant lifestyle.",
      price: "$45.99",
      url: "#",
      image: "/food.png",
    }
  ],
  Sad: [
    {
      name: "Mood-Lifting Chews",
      desc: "Gentle comfort treats designed to soothe and elevate your pet's mood.",
      price: "$15.50",
      url: "#",
      image: "/calm.png",
    },
    {
      name: "Comfort Probiotics",
      desc: "Promotes a healthy gut-brain axis to reduce feelings of lethargy.",
      price: "$28.00",
      url: "#",
      image: "/food.png",
    }
  ],
  Angry: [
    {
      name: "Agitation Relief Bites",
      desc: "Calming chamomile-infused treats to help de-escalate aggressive tension.",
      price: "$19.99",
      url: "#",
      image: "/calm.png",
    }
  ],
  Relaxed: [
    {
      name: "Daily Balance Gourmet",
      desc: "Maintains steady energy levels and overall wellness for a calm pet.",
      price: "$52.00",
      url: "#",
      image: "/food.png",
    }
  ],
  aggressive: [
    {
      name: "Cooling Calming Bites",
      desc: "Fast-acting hemp and chamomile blend to reduce sudden aggression.",
      price: "$24.99",
      url: "#",
      image: "/calm.png",
    }
  ],
  calm: [
    {
      name: "Steady Wellness Kibble",
      desc: "Perfectly balanced nutrition for maintaining a peaceful and calm state.",
      price: "$48.50",
      url: "#",
      image: "/food.png",
    }
  ],
  fear: [
    {
      name: "Anxiety Relief Soft Chews",
      desc: "Provides a sense of security and relaxation during fearful moments.",
      price: "$22.00",
      url: "#",
      image: "/calm.png",
    }
  ],
};

interface Props {
  emotion: string;
}

export default function FoodRecommendations({ emotion }: Props) {
  const products = RECOMMENDATIONS[emotion] || RECOMMENDATIONS["Relaxed"];

  return (
    <div style={{ marginTop: "2rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
        <ShoppingBag size={20} color="var(--accent)" />
        <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "var(--text)" }}>
          Tailored Food & Treat Recommendations
        </h3>
      </div>
      <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1.5rem" }}>
        Based on your pet&apos;s current <strong>{emotion.toLowerCase()}</strong> state, these products can help support their emotional and physical well-being.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
        {products.map((prod, idx) => (
          <motion.a
            key={idx}
            href={prod.url}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="modern-card"
            style={{
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              textDecoration: "none",
              color: "inherit",
              background: "var(--surface)",
            }}
          >
            <div style={{ width: "100%", height: "160px", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", borderBottom: "1px solid var(--border)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img 
                src={prod.image} 
                alt={prod.name} 
                style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
                onError={(e) => {
                  // Fallback if image fails to load
                  (e.target as HTMLImageElement).src = "https://via.placeholder.com/150?text=Pet+Food";
                }}
              />
            </div>
            
            <div style={{ padding: "1.25rem", display: "flex", flexDirection: "column", flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                <h4 style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--text)", margin: 0 }}>
                  {prod.name}
                </h4>
                <ExternalLink size={14} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: "0.2rem" }} />
              </div>
              
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1rem", flex: 1, lineHeight: 1.5 }}>
                {prod.desc}
              </p>
              
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto" }}>
                <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent)" }}>
                  {prod.price}
                </span>
                <span style={{ fontSize: "0.75rem", color: "#f59e0b", fontWeight: 600 }}>
                  ★★★★☆
                </span>
              </div>
            </div>
          </motion.a>
        ))}
      </div>
    </div>
  );
}
