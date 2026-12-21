import type { Metadata } from "next";
import { Lato, Old_Standard_TT } from "next/font/google";

const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-spa-sans" });
const oldStandard = Old_Standard_TT({ subsets: ["latin"], weight: "400", variable: "--font-spa-display" });

export const metadata: Metadata = {
  title: "Selene Spa forms",
  description: "Consultation and consent forms for Selene Spa clients.",
  robots: { index: false },
};

// Colours and type sampled from Selene Spa's printed forms.
const theme = {
  "--background": "#ffffff",
  "--foreground": "#2f2a26",
  "--primary": "#5c4416",
  "--ring": "#8a6a2f",
  "--muted": "#f3efe9",
  "--muted-foreground": "#665d52",
  "--border": "#ddd4c6",
  "--input": "#a89b87",
  "--destructive": "#a3261b",
  "--font-sans": "var(--font-spa-sans)",
  "--font-display": "var(--font-spa-display)",
} as React.CSSProperties;

export default function SpaFormsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={theme}
      className={`${lato.variable} ${oldStandard.variable} min-h-dvh bg-background font-sans text-base text-foreground`}
    >
      {children}
    </div>
  );
}
