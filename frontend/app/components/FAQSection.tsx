// === frontend/app/components/FAQSection.tsx ===
"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, HelpCircle } from "lucide-react";

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  tag: string;
}

const FAQS: FAQItem[] = [
  {
    id: "stress-signs",
    tag: "Behaviour",
    question: "How do I know if my pet is stressed or anxious?",
    answer:
      "Common signs include excessive panting, yawning outside of tiredness, tail tucked between legs, flat ears, pacing, hiding, loss of appetite, and destructive behaviour. Cats may over-groom or stop using their litter box. If you notice three or more of these simultaneously, reduce environmental stimulation and consult a vet if symptoms persist beyond 24–48 hours.",
  },
  {
    id: "aggression",
    tag: "Safety",
    question: "What should I do if my pet suddenly shows aggression?",
    answer:
      "Do NOT punish or make direct eye contact. Speak in a calm, low voice and slowly back away without turning your back. Remove the trigger (another animal, loud noise, unfamiliar person) if possible. Give your pet a quiet, dimly-lit safe space. Aggression that appears suddenly may indicate pain — schedule a vet examination within 48 hours if the behaviour is new.",
  },
  {
    id: "vet-frequency",
    tag: "Healthcare",
    question: "How often should I take my pet to the vet?",
    answer:
      "Puppies and kittens under 1 year: every 3–4 weeks for vaccinations and deworming. Adult pets (1–7 years): annual wellness check-up minimum. Senior pets (7+ years): every 6 months, as they are prone to arthritis, dental disease, kidney issues, and diabetes. Always visit immediately if your pet stops eating, vomits repeatedly, breathes with difficulty, or has a wound.",
  },
  {
    id: "toxic-foods",
    tag: "Nutrition",
    question: "What foods are toxic to dogs and cats?",
    answer:
      "Dogs: grapes, raisins, onions, garlic, chocolate, xylitol (in sugar-free gum/peanut butter), macadamia nuts, avocado, alcohol, and raw yeast dough. Cats: onions, garlic, raw fish, alcohol, caffeine, chocolate, dog food (lacks taurine), and lilies (extremely toxic, even water from the vase). When in doubt, call a vet immediately — do not wait for symptoms.",
  },
  {
    id: "new-pet",
    tag: "Introductions",
    question: "How do I introduce a new pet to my home safely?",
    answer:
      "Start with scent swapping — exchange bedding between the new and resident pet for 3–5 days before meeting. Allow visual contact through a baby gate before direct interaction. Feed both pets on opposite sides of a closed door to create a positive association. Supervised face-to-face meetings should be short (5–10 min), positive, and in a neutral space. Full integration can take 2–4 weeks; rushing increases the risk of lasting conflict.",
  },
  {
    id: "illness-signs",
    tag: "Health",
    question: "What are early warning signs of illness I should watch for?",
    answer:
      "Key red flags: sudden weight loss or gain, lethargy lasting more than 24 hours, changes in water intake or urination frequency, coughing or sneezing lasting more than 3 days, cloudy or red eyes, limping, a bloated abdomen, pale or white gums, or unusual lumps. Pale gums and abdominal bloating are veterinary emergencies — go immediately.",
  },
  {
    id: "calm-anxious",
    tag: "Behaviour",
    question: "How do I calm an anxious or fearful pet during thunderstorms or fireworks?",
    answer:
      "Create a den-like refuge with familiar blankets away from windows. Use white noise or calming music (studies show classical music reduces pet stress). Do NOT over-reassure or coddle excessively as this can reinforce anxious behaviour. Compression wraps (Thundershirts) work for some dogs. Consult a vet about pheromone diffusers (Adaptil for dogs, Feliway for cats) or short-term anti-anxiety medication for severe cases.",
  },
  {
    id: "coat-grooming",
    tag: "Grooming",
    question: "How often should I groom my pet, and what does poor coat quality signal?",
    answer:
      "Short-haired dogs: brush weekly, bath monthly. Long-haired dogs/cats: brush every 2–3 days to prevent matting, bath every 4–6 weeks. Dull, brittle coat, excessive shedding or dandruff can indicate poor nutrition (omega-3 deficiency), hypothyroidism, allergies, or parasites. A healthy coat is glossy, smooth, and odour-neutral. If you notice black pepper-like specks at the skin base, suspect fleas.",
  },
  {
    id: "training-basics",
    tag: "Training",
    question: "What is the single most effective training principle for pets?",
    answer:
      "Positive reinforcement — rewarding desired behaviours within 2 seconds of them occurring. Use high-value treats, verbal praise (happy tone), and petting. Never use physical punishment; it damages trust and increases aggression. Keep training sessions short (5–10 minutes), end on a success, and be consistent. Clicker training is a highly effective marker-based method. Cats are equally trainable using the same principles — they simply require more patience.",
  },
];

export default function FAQSection() {
  const [openId, setOpenId] = useState<string | null>(null);

  const toggle = (id: string) => setOpenId((prev) => (prev === id ? null : id));

  const TAG_COLORS: Record<string, string> = {
    Behaviour: "#3b82f6",
    Safety: "#ff3b3b",
    Healthcare: "#00ff88",
    Nutrition: "#f59e0b",
    Introductions: "#a855f7",
    Health: "#ff3b3b",
    Grooming: "#00d4ff",
    Training: "#00ff88",
  };

  return (
    <section id="faq-section">
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
        <HelpCircle size={18} color="var(--accent)" />
        <span style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--text)", letterSpacing: "-0.02em" }}>
          Pet Care FAQ
        </span>
      </div>
      <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "1.75rem" }}>
        Common questions about handling, health, and behaviour — answered by pet care specialists.
      </p>

      {/* Accordion */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {FAQS.map((faq, idx) => {
          const isOpen = openId === faq.id;
          const tagColor = TAG_COLORS[faq.tag] ?? "var(--accent)";

          return (
            <motion.div
              key={faq.id}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.04, duration: 0.25 }}
              className="modern-card"
              style={{
                border: `1px solid ${isOpen ? "var(--accent)" : "transparent"}`,
                transition: "border-color 0.2s",
                overflow: "hidden",
              }}
            >
              {/* Question row */}
              <button
                id={`faq-${faq.id}`}
                onClick={() => toggle(faq.id)}
                style={{
                  width: "100%", display: "flex", alignItems: "center", gap: "0.75rem",
                  padding: "1rem 1.25rem", background: "transparent", border: "none",
                  cursor: "pointer", textAlign: "left",
                }}
              >
                <span
                  style={{
                    fontSize: "0.75rem", fontWeight: 500,
                    padding: "0.2rem 0.6rem", border: `1px solid ${tagColor}`, borderRadius: "12px",
                    color: tagColor, flexShrink: 0, fontFamily: "inherit",
                  }}
                >
                  {faq.tag}
                </span>
                <span style={{ flex: 1, fontSize: "0.95rem", color: isOpen ? "var(--accent)" : "var(--text)", fontWeight: 600, lineHeight: 1.4 }}>
                  {faq.question}
                </span>
                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  style={{ flexShrink: 0, color: "var(--text-muted)", display: "flex" }}
                >
                  <ChevronDown size={18} />
                </motion.span>
              </button>

              {/* Answer */}
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="answer"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    style={{ overflow: "hidden" }}
                  >
                    <div
                      style={{
                        padding: "0 1.25rem 1.25rem 1.25rem",
                        borderTop: "1px solid var(--border)",
                        paddingTop: "1rem",
                      }}
                    >
                      <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: 1.6 }}>
                        {faq.answer}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
