import type { ScreeningAnswer, ScreeningQuestion } from "../lib/screening";
import type { PersonalityProfile } from "../lib/personality";

export type ApplicationStatus =
  | "received"          // Beérkezett
  | "ai_screening"      // Előszűrés & HR átnézés
  | "in_review"         // Elbírálás alatt
  | "confirmed"         // Visszaigazolva – Időpontegyeztetés
  | "rejected"          // Elutasítva (Kötelező HR indoklással)
  | "position_filled"   // Pozíció betöltve / Lezárult
  | "no_show";          // Interjú elmaradt / Megjegyzéssel lezárva

export interface StatusMeta {
  id: ApplicationStatus;
  label: string;
  shortLabel: string;
  description: string;
  colorHex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  stepOrder: number;
}

export const STATUS_CONFIG: Record<ApplicationStatus, StatusMeta> = {
  received: {
    id: "received",
    label: "Beérkezett",
    shortLabel: "Beérkezett",
    description: "A rendszer rögzítette a jelentkezést és továbbította a HR-nek.",
    colorHex: "#559477",
    bgClass: "bg-[#E3EFE6]/70",
    textClass: "text-[#24332C]",
    borderClass: "border-[#559477]/40",
    stepOrder: 1,
  },
  ai_screening: {
    id: "ai_screening",
    label: "Előszűrés & HR átnézés",
    shortLabel: "Előszűrés",
    description: "A konkrét válaszok és a profil HR-átnézése.",
    colorHex: "#467F65",
    bgClass: "bg-[#E3EFE6]",
    textClass: "text-[#24332C]",
    borderClass: "border-[#559477]",
    stepOrder: 2,
  },
  in_review: {
    id: "in_review",
    label: "Elbírálás alatt",
    shortLabel: "Elbírálás alatt",
    description: "A szakmai vezető személyesen átnézi a profilt és a portfóliót.",
    colorHex: "#B45309",
    bgClass: "bg-[#B45309]/12",
    textClass: "text-[#B45309]",
    borderClass: "border-[#B45309]/35",
    stepOrder: 3,
  },
  confirmed: {
    id: "confirmed",
    label: "Visszaigazolva – Időpontegyeztetés",
    shortLabel: "Visszaigazolva / Interjú",
    description: "Sikeres továbbjutás! Válassz interjúidőpontot a beépített naptárban.",
    colorHex: "#15803D",
    bgClass: "bg-[#15803D]/12",
    textClass: "text-[#15803D]",
    borderClass: "border-[#15803D]/35",
    stepOrder: 4,
  },
  rejected: {
    id: "rejected",
    label: "Elutasítva",
    shortLabel: "Elutasítva",
    description: "Kötelező szakmai HR indoklással és építő visszajelzéssel lezárva.",
    colorHex: "#BE123C",
    bgClass: "bg-[#BE123C]/10",
    textClass: "text-[#BE123C]",
    borderClass: "border-[#BE123C]/35",
    stepOrder: 5,
  },
  position_filled: {
    id: "position_filled",
    label: "Pozíció betöltve / Lezárult",
    shortLabel: "Pozíció betöltve",
    description: "A munkáltató másik jelölttel töltötte be a pozíciót.",
    colorHex: "#5C6F65",
    bgClass: "bg-[#5C6F65]/12",
    textClass: "text-[#5C6F65]",
    borderClass: "border-[#5C6F65]/35",
    stepOrder: 5,
  },
  no_show: {
    id: "no_show",
    label: "Interjú elmaradt / Megjegyzéssel lezárva",
    shortLabel: "Interjú elmaradt",
    description: "Valamelyik fél nem jelent meg az interjún vagy nem jelzett vissza.",
    colorHex: "#BE123C",
    bgClass: "bg-[#BE123C]/15",
    textClass: "text-[#BE123C]",
    borderClass: "border-[#BE123C]/45",
    stepOrder: 5,
  },
};

const STATUS_EN: Record<ApplicationStatus, { label: string; shortLabel: string; description: string }> = {
  received: { label: "Received", shortLabel: "Received", description: "The system has recorded the application and forwarded it to HR." },
  ai_screening: { label: "Screening & HR review", shortLabel: "Screening", description: "HR review of your concrete screening answers and profile." },
  in_review: { label: "Under review", shortLabel: "Under review", description: "The hiring manager is personally reviewing the profile and portfolio." },
  confirmed: { label: "Confirmed – Scheduling", shortLabel: "Confirmed / Interview", description: "You made it to the next round! Pick an interview slot in the built-in calendar." },
  rejected: { label: "Rejected", shortLabel: "Rejected", description: "Closed with a mandatory professional HR justification and constructive feedback." },
  position_filled: { label: "Position filled / Closed", shortLabel: "Position filled", description: "The employer filled the position with another candidate." },
  no_show: { label: "Interview missed / Closed with note", shortLabel: "Interview missed", description: "One of the parties did not show up for the interview or did not respond." },
};

/** STATUS_CONFIG with labels in the requested language */
export function getStatusConfig(lang: "en" | "hu"): Record<ApplicationStatus, StatusMeta> {
  if (lang === "hu") return STATUS_CONFIG;
  const out = {} as Record<ApplicationStatus, StatusMeta>;
  (Object.keys(STATUS_CONFIG) as ApplicationStatus[]).forEach((k) => {
    out[k] = { ...STATUS_CONFIG[k], ...STATUS_EN[k] };
  });
  return out;
}

export interface JobPosting {
  id: string;
  employerId?: string;
  title: string;
  company: string;
  companyLogoText: string;
  location: string;
  workMode: "Távmunka" | "Hibrid" | "Irodai";
  experienceLevel?: "Junior" | "Medior" | "Senior" | "Lead";
  salaryRange: string;
  salaryMin: number;
  salaryMax: number;
  avgResponseTime?: string;
  reliabilityRate: number; // 0-100%
  reliabilityIncidents: number;
  feedbackGuaranteeDays: number;
  postedAt: string;
  isClosed: boolean;
  description: string;
  requirements: string[];
  benefits: string[];
  availableSlots: string[];
  packageTier?: string;
  screeningQuestions?: ScreeningQuestion[];
}

export interface ApplicationItem {
  id: string;
  jobId: string;
  candidateId: string;
  candidateName: string;
  candidateRole: string;
  candidateEmail: string;
  candidatePhone: string;
  candidateLocation: string;
  candidateExperienceYears: number;
  candidateSkills: string[];
  candidateBio: string;
  status: ApplicationStatus;
  appliedAt: string;
  updatedAt: string;
  aiMatchScore: number; // 0-100%
  aiStrengths: string[];
  aiMissingSkills: string[];
  aiExperienceFit: string;
  selectedInterviewSlot?: string;
  hrRejectionReason?: string;
  noShowReportedBy?: "candidate" | "employer";
  noShowReason?: string;
  candidateInternalWarning?: string;
  candidateCvPath?: string;
  candidateGeneralMotivation?: string;
  candidateWorkLikes?: string;
  candidateWorkDislikes?: string;
  candidatePersonalityProfile?: PersonalityProfile | null;
  screeningAnswers?: ScreeningAnswer[];
  timeline: {
    date: string;
    title: string;
    detail: string;
    actor: "Rendszer" | "AI Asszisztens" | "HR" | "Munkavállaló";
  }[];
}

export interface NotificationLog {
  id: string;
  recipientRole: "candidate" | "employer" | "both";
  recipientName: string;
  recipientEmail: string;
  subject: string;
  message: string;
  emailBodyHtml: string;
  createdAt: string;
  read: boolean;
  type: "status_change" | "interview" | "no_show" | "position_filled" | "new_application" | "screening_rejected";
}

export type EnterIntent =
  | { action: "jobs" }
  | { action: "login"; role?: "candidate" | "employer" }
  | { action: "register"; role?: "candidate" | "employer"; packageTier?: string };

export interface CandidateProfile {
  id: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  experienceYears: number;
  expectedSalary: string;
  skills: string[];
  bio: string;
  cvFileName: string;
  reliabilityBadge: string;
  internalWarnings: string[];
  experienceHistory: {
    role: string;
    company: string;
    period: string;
    highlights: string;
  }[];
  generalMotivation?: string;
  workLikes?: string;
  workDislikes?: string;
  personalityProfile?: PersonalityProfile | null;
}

