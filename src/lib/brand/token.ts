export const WORKS24_BRAND = {
  name: "Works24",
  domain: "https://works24.in",
  colors: {
    navy: {
      DEFAULT: "#062463",
      dark: "#031233",
      light: "#0F3D91",
      soft: "#EEF3FB",
    },
    gold: {
      DEFAULT: "#D99B26",
      light: "#F4C95D",
      dark: "#9E6B11",
      soft: "#FDF8EC",
    },
    surface: {
      canvas: "#FAF9F6",
      elevated: "#FFFFFF",
      muted: "#F3F1EC",
      border: "#E6E2D8",
    },
    ink: {
      primary: "#0B192C",
      secondary: "#475569",
    },
  },
} as const;

export type UserPersona = "CANDIDATE" | "FREELANCER" | "EMPLOYER" | "ADMIN";

export const PERSONA_BADGE_STYLES: Record<
  UserPersona,
  { label: string; badgeClass: string }
> = {
  CANDIDATE: {
    label: "Job Seeker",
    badgeClass:
      "bg-brand-navy-soft text-brand-navy border border-brand-navy/20",
  },
  FREELANCER: {
    label: "Freelancer",
    badgeClass:
      "bg-brand-gold-soft text-brand-gold-dark border border-brand-gold/35",
  },
  EMPLOYER: {
    label: "Verified Employer",
    badgeClass:
      "bg-brand-navy-dark text-brand-gold-light border border-brand-gold/40",
  },
  ADMIN: {
    label: "Platform Admin",
    badgeClass:
      "bg-surface-muted text-ink-primary border border-border-subtle",
  },
};