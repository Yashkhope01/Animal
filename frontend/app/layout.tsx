// === frontend/app/layout.tsx ===

import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "./context/AuthContext";
import { ProfilesProvider } from "./context/ProfilesContext";
import { ThemeProvider } from "./components/ThemeProvider";

export const metadata: Metadata = {
  title: "PetScan | AI Emotion Tracking",
  description:
    "Upload a photo or video of your pet to instantly identify their emotional state using AI. Get personalised care recommendations.",
  keywords: ["pet emotion", "AI", "pet care", "animal emotion recognition"],
  authors: [{ name: "PetScan" }],
  openGraph: {
    title: "PetScan | AI Emotion Tracking",
    description: "Instantly understand your pet's emotional state with AI.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body style={{ backgroundColor: "var(--bg)", color: "var(--text)", minHeight: "100vh" }}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <AuthProvider>
            <ProfilesProvider>
              {children}
            </ProfilesProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
