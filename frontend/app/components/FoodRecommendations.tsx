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
      name: "Purina Pro Plan Sport",
      desc: "High-protein formula to fuel their active and happy lifestyle.",
      price: "$19.99",
      url: "https://www.amazon.com/s?k=purina+pro+plan+sport",
      image: "https://m.media-amazon.com/images/I/81e57lR4i8L._AC_SX679_.jpg",
    },
    {
      name: "Zuke's Mini Naturals",
      desc: "Perfect training treats for reinforcing positive, happy behavior.",
      price: "$8.99",
      url: "https://www.amazon.com/s?k=zukes+mini+naturals",
      image: "https://m.media-amazon.com/images/I/81E1g7zT8UL._AC_SX679_.jpg",
    },
    {
      name: "KONG Stuff'N Easy Treat",
      desc: "A delicious reward that keeps them engaged and joyful.",
      price: "$6.49",
      url: "https://www.amazon.com/s?k=kong+easy+treat",
      image: "https://m.media-amazon.com/images/I/71R2K2Zp3DL._AC_SX679_.jpg",
    }
  ],
  Sad: [
    {
      name: "Zesty Paws Calming Bites",
      desc: "Premium chews to help soothe stress and elevate mood.",
      price: "$29.97",
      url: "https://www.amazon.com/s?k=zesty+paws+calming+bites",
      image: "https://m.media-amazon.com/images/I/81I-rQ59t1L._AC_SX679_.jpg",
    },
    {
      name: "Purina Calming Care",
      desc: "Probiotic supplement known to promote a calm demeanor.",
      price: "$49.50",
      url: "https://www.amazon.com/s?k=purina+calming+care",
      image: "https://m.media-amazon.com/images/I/71k4v739k1L._AC_SX679_.jpg",
    },
    {
      name: "Greenies Dental Treats",
      desc: "A tasty comfort chew that also cleans their teeth.",
      price: "$17.98",
      url: "https://www.amazon.com/s?k=greenies+dental+treats",
      image: "https://m.media-amazon.com/images/I/81I35pG2nEL._AC_SX679_.jpg",
    }
  ],
  Angry: [
    {
      name: "ThunderWunders Chews",
      desc: "Melatonin and chamomile blend to quickly reduce agitation.",
      price: "$24.99",
      url: "https://www.amazon.com/s?k=thunderwunders+calming+chews",
      image: "https://m.media-amazon.com/images/I/71N7eO1r3vL._AC_SX679_.jpg",
    },
    {
      name: "Lickimat Soother",
      desc: "Pair with peanut butter — repetitive licking releases endorphins.",
      price: "$9.99",
      url: "https://www.amazon.com/s?k=lickimat+soother",
      image: "https://m.media-amazon.com/images/I/71qS3-l-n2L._AC_SX679_.jpg",
    },
    {
      name: "Hemp Calming Treats",
      desc: "Natural hemp seed formula to ease aggressive tension.",
      price: "$21.95",
      url: "https://www.amazon.com/s?k=hemp+calming+treats+for+dogs",
      image: "https://m.media-amazon.com/images/I/81M7rO1s8tL._AC_SX679_.jpg",
    }
  ],
  Relaxed: [
    {
      name: "Hill's Science Diet Adult",
      desc: "Balanced daily nutrition for maintaining steady, relaxed health.",
      price: "$44.99",
      url: "https://www.amazon.com/s?k=hills+science+diet+adult",
      image: "https://m.media-amazon.com/images/I/81p2J5r5XKL._AC_SX679_.jpg",
    },
    {
      name: "Blue Buffalo Life Protection",
      desc: "Antioxidant-rich formula for everyday wellness.",
      price: "$60.98",
      url: "https://www.amazon.com/s?k=blue+buffalo+life+protection",
      image: "https://m.media-amazon.com/images/I/81b2Z2yM1LL._AC_SX679_.jpg",
    },
    {
      name: "Wellness Soft Puppy Bites",
      desc: "Gentle, easy-to-digest treats for relaxed bonding time.",
      price: "$5.49",
      url: "https://www.amazon.com/s?k=wellness+soft+puppy+bites",
      image: "https://m.media-amazon.com/images/I/81-0j7u6jGL._AC_SX679_.jpg",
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
