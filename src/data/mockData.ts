import type { ScreeningAnswer, ScreeningQuestion } from "../lib/screening";
import type { PersonalityProfile } from "../lib/personality";

export type ApplicationStatus =
  | "received"          // Beérkezett
  | "ai_screening"      // AI és HR előszűrés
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
    colorHex: "#4A7C6F",
    bgClass: "bg-[#D1E2DC]/60",
    textClass: "text-[#1C352D]",
    borderClass: "border-[#4A7C6F]/40",
    stepOrder: 1,
  },
  ai_screening: {
    id: "ai_screening",
    label: "Előszűrés & HR átnézés",
    shortLabel: "Előszűrés",
    description: "A konkrét válaszok és a profil HR-átnézése.",
    colorHex: "#4A7C6F",
    bgClass: "bg-[#D1E2DC]",
    textClass: "text-[#1C352D]",
    borderClass: "border-[#4A7C6F]",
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
    colorHex: "#64748B",
    bgClass: "bg-[#64748B]/12",
    textClass: "text-[#64748B]",
    borderClass: "border-[#64748B]/35",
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
  avgResponseTime: string;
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

export const INITIAL_CANDIDATE_PROFILE: CandidateProfile = {
  id: "cand-anna",
  name: "Kovács Anna",
  title: "Senior Product Designer & Frontend UX Specialist",
  email: "kovacs.anna@clearjob-demo.hu",
  phone: "+36 30 458 9210",
  location: "Budapest",
  experienceYears: 6,
  expectedSalary: "Bruttó 1 150 000 – 1 350 000 Ft",
  skills: [
    "Figma",
    "Design Systems",
    "React",
    "TypeScript",
    "Tailwind CSS",
    "UX Kutatás",
    "Prototípus-készítés",
    "WCAG Akadálymentesség",
  ],
  bio: "6+ év tapasztalattal rendelkező digitális terméktervező és UI/UX mérnök. B2B SaaS platformok, pénzügyi alkalmazások és komplex adatvizualizációs felületek tervezésében szereztem gyakorlatot, erős React/TypeScript megvalósítási háttérrel.",
  cvFileName: "Kovacs_Anna_CV_Portfolio_2026.pdf",
  reliabilityBadge: "100% Megbízható Jelölt (4/4 pontos interjú-részvétel)",
  internalWarnings: [],
  experienceHistory: [
    {
      role: "Senior Product Designer",
      company: "FinFlow Digital Zrt.",
      period: "2023 – Jelenleg",
      highlights: "Vállalati design system felépítése 40+ komponenssel, konverzió növelése 28%-kal.",
    },
    {
      role: "UI/UX & Frontend Fejlesztő",
      company: "NextWave Studio Kft.",
      period: "2020 – 2023",
      highlights: "React alapú ügyfélportálok tervezése és komponenskönyvtár fejlesztése.",
    },
  ],
};

export const INITIAL_JOBS: JobPosting[] = [
  {
    id: "job-1",
    title: "Senior Product Designer (Design System & SaaS)",
    company: "GreenTech Solutions Kft.",
    companyLogoText: "GT",
    location: "Budapest",
    workMode: "Hibrid",
    experienceLevel: "Senior",
    salaryRange: "Bruttó 1 200 000 – 1 450 000 Ft / hó",
    salaryMin: 1200000,
    salaryMax: 1450000,
    avgResponseTime: "1,2 munkanap",
    reliabilityRate: 98,
    reliabilityIncidents: 0,
    feedbackGuaranteeDays: 3,
    postedAt: "2 napja",
    isClosed: false,
    description:
      "A GreenTech Solutions európai vállalatok fenntarthatósági és ESG folyamatait digitalizálja. Olyan Senior Product Designert keresünk, aki nemcsak Figma-ban tervez, hanem érti a modern React komponens-architektúrát és szereti az átlátható, adatvezérelt termékfejlesztést.",
    requirements: [
      "Legalább 4-5 év digitális terméktervezői (UI/UX) tapasztalat",
      "Figma és komponens-alapú Design System magas szintű ismerete",
      "Frontend alapok ismerete (React / Tailwind CSS / HTML5)",
      "Felhasználói interjúk és használhatósági tesztek önálló vezetése",
    ],
    benefits: [
      "Heti 3-4 nap home office (budapesti panorámás zöld iroda)",
      "Éves 450 000 Ft egyéni képzési és konferencia keret",
      "Privát egészségbiztosítás és SZÉP-kártya keret",
      "100% transzparens, 2 körös kiválasztási folyamat garantált visszajelzéssel",
    ],
    availableSlots: [
      "2026. dec. 2. (szerda) 10:00 – 10:45",
      "2026. dec. 3. (csütörtök) 14:00 – 14:45",
      "2026. dec. 4. (péntek) 11:00 – 11:45",
      "2026. dec. 7. (hétfő) 15:30 – 16:15",
    ],
    packageTier: "Pro AI ATS",
  },
  {
    id: "job-2",
    title: "Full-Stack TypeScript / React Fejlesztő",
    company: "GreenTech Solutions Kft.",
    companyLogoText: "GT",
    location: "Távmunka (Magyarország)",
    workMode: "Távmunka",
    experienceLevel: "Medior",
    salaryRange: "Bruttó 1 050 000 – 1 300 000 Ft / hó",
    salaryMin: 1050000,
    salaryMax: 1300000,
    avgResponseTime: "1,5 munkanap",
    reliabilityRate: 98,
    reliabilityIncidents: 0,
    feedbackGuaranteeDays: 3,
    postedAt: "4 napja",
    isClosed: false,
    description:
      "Felhőalapú karbonlábnyom-elemző platformunk fejlesztőcsapatába keresünk önálló, tiszta kódot író Full-Stack TypeScript fejlesztőt teljes távmunkában.",
    requirements: [
      "3+ év tapasztalat React és TypeScript alapú webalkalmazások fejlesztésében",
      "Node.js és PostgreSQL / Supabase gyakorlati ismerete",
      "REST és GraphQL API-k tervezése és integrációja",
      "Git munkafolyamatok és automatizált tesztelés ismerete",
    ],
    benefits: [
      "100% távmunka bárhonnan Magyarországon belül",
      "MacBook Pro M4 munkaeszköz és otthoni iroda-támogatás",
      "Rugalmas, törzsidős munkarend",
    ],
    availableSlots: [
      "2026. dec. 2. (szerda) 13:00 – 13:45",
      "2026. dec. 3. (csütörtök) 16:00 – 16:45",
      "2026. dec. 4. (péntek) 09:30 – 10:15",
    ],
    packageTier: "Pro AI ATS",
  },
  {
    id: "job-3",
    title: "AI & Automatizációs Projektmenedzser",
    company: "NovaPulse Consulting Zrt.",
    companyLogoText: "NP",
    location: "Budapest",
    workMode: "Hibrid",
    experienceLevel: "Senior",
    salaryRange: "Bruttó 1 300 000 – 1 600 000 Ft / hó",
    salaryMin: 1300000,
    salaryMax: 1600000,
    avgResponseTime: "2,1 munkanap",
    reliabilityRate: 94,
    reliabilityIncidents: 0,
    feedbackGuaranteeDays: 5,
    postedAt: "5 napja",
    isClosed: false,
    description:
      "Nagyvállalati ügyfeleink AI-alapú munkafolyamat-automatizálási projektjeinek vezetésére keresünk agilis, üzleti és technológiai nyelven egyaránt beszélő projektmenedzsert.",
    requirements: [
      "4+ év IT vagy digitális transzformációs projektmenedzsment tapasztalat",
      "Generatív AI eszközök, LLM munkafolyamatok és folyamatoptimalizálás ismerete",
      "Magabiztos angol és magyar tárgyalási készség",
      "Agilis (Scrum / Kanban) módszertani gyakorlat",
    ],
    benefits: [
      "Prémium negyedéves teljesítménybónusz",
      "Céges autó vagy mobilitási csomag",
      "Nemzetközi ügyfélprojektek",
    ],
    availableSlots: [
      "2026. dec. 3. (csütörtök) 11:00 – 11:45",
      "2026. dec. 4. (péntek) 14:30 – 15:15",
    ],
    packageTier: "Enterprise Korlátlan",
  },
  {
    id: "job-4",
    title: "Vállalati Pénzügyi Elemző & Controller",
    company: "Danube Horizont Logisztika Kft.",
    companyLogoText: "DH",
    location: "Győr / Hibrid",
    workMode: "Hibrid",
    experienceLevel: "Medior",
    salaryRange: "Bruttó 850 000 – 1 050 000 Ft / hó",
    salaryMin: 850000,
    salaryMax: 1050000,
    avgResponseTime: "6,8 munkanap",
    reliabilityRate: 76,
    reliabilityIncidents: 2,
    feedbackGuaranteeDays: 7,
    postedAt: "1 hete",
    isClosed: false,
    description:
      "Regionális logisztikai központunk pénzügyi csapatába keresünk elemző gondolkodású Controllert havi zárások, cash-flow előrejelzések és vezetői riportok támogatására.",
    requirements: [
      "Felsőfokú gazdasági végzettség és 2-4 év controlling tapasztalat",
      "Magas szintű Excel és PowerBI ismeret",
      "SAP FI/CO modul ismerete előny",
    ],
    benefits: [
      "Stabil nemzetközi hátterű vállalat",
      "Heti 2 nap home office lehetőség",
      "Cafeteria és év végi bónusz",
    ],
    availableSlots: [
      "2026. dec. 4. (péntek) 10:00 – 10:45",
      "2026. dec. 8. (kedd) 13:30 – 14:15",
    ],
    packageTier: "Start Transzparens",
  },
  {
    id: "job-5",
    title: "B2B Ügyfélkapcsolati és Sales Manager",
    company: "EcoPack Hungary Kft.",
    companyLogoText: "EP",
    location: "Debrecen / Távmunka",
    workMode: "Távmunka",
    experienceLevel: "Junior",
    salaryRange: "Bruttó 680 000 – 890 000 Ft + jutalék",
    salaryMin: 680000,
    salaryMax: 890000,
    avgResponseTime: "1,8 munkanap",
    reliabilityRate: 96,
    reliabilityIncidents: 0,
    feedbackGuaranteeDays: 4,
    postedAt: "1 hete",
    isClosed: false,
    description:
      "Fenntartható csomagolástechnikai megoldásaink értékesítésére és meglévő kiemelt partnereink gondozására keresünk lendületes B2B kapcsolattartót.",
    requirements: [
      "1-3 év B2B értékesítési vagy ügyfélkapcsolati tapasztalat",
      "CRM rendszerek (HubSpot / Pipedrive) magabiztos használata",
      "Kiváló kommunikációs és tárgyalási készség",
    ],
    benefits: [
      "Átlátható alapbér + felső korlát nélküli jutalékrendszer",
      "Rugalmas munkavégzés, modern eszközpark",
    ],
    availableSlots: [
      "2026. dec. 3. (csütörtök) 09:00 – 09:45",
      "2026. dec. 7. (hétfő) 14:00 – 14:45",
    ],
    packageTier: "Start Transzparens",
  },
];

export const INITIAL_APPLICATIONS: ApplicationItem[] = [
  // 1. Kovács Anna -> GreenTech Senior Product Designer (Visszaigazolva - Időpontegyeztetés!)
  {
    id: "app-101",
    jobId: "job-1",
    candidateId: "cand-anna",
    candidateName: "Kovács Anna",
    candidateRole: "Senior Product Designer & Frontend UX Specialist",
    candidateEmail: "kovacs.anna@clearjob-demo.hu",
    candidatePhone: "+36 30 458 9210",
    candidateLocation: "Budapest",
    candidateExperienceYears: 6,
    candidateSkills: ["Figma", "Design Systems", "React", "TypeScript", "Tailwind CSS", "UX Kutatás"],
    candidateBio:
      "6+ év SaaS terméktervezői tapasztalat, 40+ komponensből álló vállalati Design System építése és React/TypeScript frontend megvalósítási gyakorlat.",
    status: "confirmed",
    appliedAt: "2026. nov. 25. 09:15",
    updatedAt: "2026. nov. 28. 14:20",
    aiMatchScore: 96,
    aiStrengths: [
      "Kiemelkedő (6 év) B2B SaaS és Design System tapasztalat, ami 100%-ban lefedi a kiírást",
      "Ritka kombináció: Figma tervezés mellett aktív React + TypeScript + Tailwind CSS tudás",
      "Bérigénye (1,15–1,35M Ft) pontosan illeszkedik a meghirdetett sávba (1,2–1,45M Ft)",
    ],
    aiMissingSkills: ["ESG / fenntarthatósági iparági domain tapasztalat (gyorsan betanítható)"],
    aiExperienceFit: "Kiváló illeszkedés (Senior szint, azonnali önálló munkavégzésre képes)",
    selectedInterviewSlot: "2026. dec. 3. (csütörtök) 14:00 – 14:45",
    timeline: [
      {
        date: "2026. nov. 25. 09:15",
        title: "Beérkezett",
        detail: "Önéletrajz és portfólió rögzítve a ClearJob rendszerében.",
        actor: "Rendszer",
      },
      {
        date: "2026. nov. 25. 09:16",
        title: "AI és HR előszűrés (96% egyezés)",
        detail: "Az AI Asszisztens kiemelkedő (96%) megfelelést állapított meg.",
        actor: "AI Asszisztens",
      },
      {
        date: "2026. nov. 26. 11:30",
        title: "Elbírálás alatt",
        detail: "Szabó Gábor (HR) és a Product Lead átnézte a portfóliódat.",
        actor: "HR",
      },
      {
        date: "2026. nov. 28. 14:20",
        title: "Visszaigazolva – Időpontegyeztetés",
        detail: "Meghívás szakmai interjúra! Lefoglalt időpont: 2026. dec. 3. 14:00.",
        actor: "HR",
      },
    ],
  },
  // 2. Kovács Anna -> NovaPulse AI Projektmenedzser (Elbírálás alatt)
  {
    id: "app-102",
    jobId: "job-3",
    candidateId: "cand-anna",
    candidateName: "Kovács Anna",
    candidateRole: "Senior Product Designer & Frontend UX Specialist",
    candidateEmail: "kovacs.anna@clearjob-demo.hu",
    candidatePhone: "+36 30 458 9210",
    candidateLocation: "Budapest",
    candidateExperienceYears: 6,
    candidateSkills: ["UX Kutatás", "Agilis termékfejlesztés", "Figma", "React"],
    candidateBio: "Digitális termékfejlesztési és UX folyamatok vezetése agilis csapatokban.",
    status: "in_review",
    appliedAt: "2026. nov. 26. 16:40",
    updatedAt: "2026. nov. 28. 10:05",
    aiMatchScore: 78,
    aiStrengths: [
      "Erős agilis termékfejlesztési és stakeholder-kezelési rutin",
      "Kiváló digitális eszközismeret",
    ],
    aiMissingSkills: ["Formális PMP / Prince2 projektmenedzsment minősítés"],
    aiExperienceFit: "Jó illeszkedés (UX/Product irányból érkező jelölt)",
    timeline: [
      {
        date: "2026. nov. 26. 16:40",
        title: "Beérkezett",
        detail: "Jelentkezés elküldve.",
        actor: "Rendszer",
      },
      {
        date: "2026. nov. 27. 08:50",
        title: "AI és HR előszűrés (78% egyezés)",
        detail: "Előszűrés sikeresen teljesítve.",
        actor: "AI Asszisztens",
      },
      {
        date: "2026. nov. 28. 10:05",
        title: "Elbírálás alatt",
        detail: "A szakmai vezető jelenleg vizsgálja a pályázatot (válaszgarancia: 2 napon belül).",
        actor: "HR",
      },
    ],
  },
  // 3. Kovács Anna -> Danube Horizont (PÉLDA 1: Munkáltató nem jelent meg az interjún!)
  {
    id: "app-103",
    jobId: "job-4",
    candidateId: "cand-anna",
    candidateName: "Kovács Anna",
    candidateRole: "Senior Product Designer & Frontend UX Specialist",
    candidateEmail: "kovacs.anna@clearjob-demo.hu",
    candidatePhone: "+36 30 458 9210",
    candidateLocation: "Budapest",
    candidateExperienceYears: 6,
    candidateSkills: ["Adatvizualizáció", "Dashboard tervezés", "PowerBI UX"],
    candidateBio: "Pénzügyi és controlling dashboardok UX tervezése.",
    status: "no_show",
    appliedAt: "2026. nov. 18. 10:00",
    updatedAt: "2026. nov. 24. 15:30",
    aiMatchScore: 68,
    aiStrengths: ["Erős pénzügyi dashboard és adatvizualizációs múlt"],
    aiMissingSkills: ["SAP FI/CO könyvelési gyakorlat"],
    aiExperienceFit: "Közepes illeszkedés",
    selectedInterviewSlot: "2026. nov. 24. (kedd) 15:00 – 15:45",
    noShowReportedBy: "candidate",
    noShowReason:
      "Munkavállalói jelentés: A munkáltató képviselője előzetes értesítés nélkül nem jelent meg a leegyeztetett online interjún, és 48 órán belül sem jelzett vissza. (A cég megbízhatósági mutatója automatikusan csökkentve.)",
    timeline: [
      {
        date: "2026. nov. 18. 10:00",
        title: "Beérkezett",
        detail: "Jelentkezés rögzítve.",
        actor: "Rendszer",
      },
      {
        date: "2026. nov. 20. 14:00",
        title: "Visszaigazolva – Időpontegyeztetés",
        detail: "Interjú időpont lefoglalva: 2026. nov. 24. 15:00.",
        actor: "Munkavállaló",
      },
      {
        date: "2026. nov. 24. 15:30",
        title: "Interjú elmaradt / Megjegyzéssel lezárva",
        detail:
          "Kovács Anna jelezte: a munkáltató nem jelent meg az interjún. A Danube Horizont Kft. megbízhatósági rátája 76%-ra módosult.",
        actor: "Munkavállaló",
      },
    ],
  },
  // 4. Másik jelölt a GreenTech Senior Product Designer pozícióra (Elbírálás alatt - 89% AI)
  {
    id: "app-104",
    jobId: "job-1",
    candidateId: "cand-balazs",
    candidateName: "Tóth Balázs",
    candidateRole: "Product Designer (UI/UX)",
    candidateEmail: "toth.balazs@pelda.hu",
    candidatePhone: "+36 20 881 3340",
    candidateLocation: "Budapest",
    candidateExperienceYears: 4,
    candidateSkills: ["Figma", "Design Systems", "Prototípus-készítés", "HTML/CSS", "User Testing"],
    candidateBio:
      "4 év tapasztalat mobil és webes SaaS alkalmazások tervezésében. Erős vizuális fókusz és Figma Auto-Layout / Variables szakértelem.",
    status: "in_review",
    appliedAt: "2026. nov. 26. 11:20",
    updatedAt: "2026. nov. 27. 15:10",
    aiMatchScore: 89,
    aiStrengths: [
      "Magas szintű Figma és Design Token ismeret",
      "4 év releváns terméktervezői tapasztalat",
    ],
    aiMissingSkills: ["React és TypeScript komponens-szintű ismeret hiányzik"],
    aiExperienceFit: "Erős Medior / Junior-Senior határán lévő profil",
    timeline: [
      {
        date: "2026. nov. 26. 11:20",
        title: "Beérkezett",
        detail: "Pályázat beérkezett.",
        actor: "Rendszer",
      },
      {
        date: "2026. nov. 27. 15:10",
        title: "Elbírálás alatt",
        detail: "Szakmai vezetői áttekintésre továbbítva.",
        actor: "HR",
      },
    ],
  },
  // 5. Másik jelölt a GreenTech Senior Product Designer pozícióra (AI és HR előszűrés - 82% AI)
  {
    id: "app-105",
    jobId: "job-1",
    candidateId: "cand-eszter",
    candidateName: "Varga Eszter",
    candidateRole: "UX Researcher & Interaction Designer",
    candidateEmail: "varga.eszter@pelda.hu",
    candidatePhone: "+36 70 512 9088",
    candidateLocation: "Szeged / Hibrid",
    candidateExperienceYears: 5,
    candidateSkills: ["UX Kutatás", "Figma", "Wireframing", "Miro", "Usability Testing"],
    candidateBio:
      "5 év UX kutatói és interakció-tervezői háttér. Komplex vállalati munkafolyamatok egyszerűsítésére specializálódtam.",
    status: "ai_screening",
    appliedAt: "2026. nov. 28. 08:45",
    updatedAt: "2026. nov. 28. 08:46",
    aiMatchScore: 82,
    aiStrengths: [
      "Kiemelkedő UX kutatási és felhasználói interjú tapasztalat",
      "5 év B2B szoftvertervezési múlt",
    ],
    aiMissingSkills: ["UI Design System építés és React/Tailwind kódolási ismeret kevésbé hangsúlyos"],
    aiExperienceFit: "Jó szakmai alap, inkább UX Research fókusszal",
    timeline: [
      {
        date: "2026. nov. 28. 08:45",
        title: "Beérkezett",
        detail: "Jelentkezés rögzítve.",
        actor: "Rendszer",
      },
      {
        date: "2026. nov. 28. 08:46",
        title: "AI és HR előszűrés (82% egyezés)",
        detail: "AI előszűrés kész, HR jóváhagyásra vár.",
        actor: "AI Asszisztens",
      },
    ],
  },
  // 6. Másik jelölt a GreenTech Senior Product Designer pozícióra (PÉLDA 2: HR jelölte, hogy a pályázó NEM JELENT MEG!)
  {
    id: "app-106",
    jobId: "job-1",
    candidateId: "cand-milan",
    candidateName: "Horváth Milán",
    candidateRole: "UI/UX Designer",
    candidateEmail: "horvath.milan@pelda.hu",
    candidatePhone: "+36 30 774 1129",
    candidateLocation: "Budapest",
    candidateExperienceYears: 3,
    candidateSkills: ["Figma", "Adobe XD", "Webdesign", "CSS"],
    candidateBio: "Ügynökségi környezetben szerzett 3 éves UI és arculattervezői tapasztalat.",
    status: "no_show",
    appliedAt: "2026. nov. 20. 13:10",
    updatedAt: "2026. nov. 27. 10:30",
    aiMatchScore: 71,
    aiStrengths: ["Esztétikus vizuális portfólió"],
    aiMissingSkills: ["Komplex SaaS termékfejlesztési tapasztalat", "TypeScript / React"],
    aiExperienceFit: "Medior szint",
    selectedInterviewSlot: "2026. nov. 27. (péntek) 10:00 – 10:45",
    noShowReportedBy: "employer",
    noShowReason: "HR jelentés: Nem jelzett vissza és nem jelent meg a lefoglalt interjún.",
    candidateInternalWarning: "⚠️ Figyelmeztetés: Nem jelzett vissza és nem jelent meg az interjún (2026.11.27.)",
    timeline: [
      {
        date: "2026. nov. 20. 13:10",
        title: "Beérkezett",
        detail: "Pályázat rögzítve.",
        actor: "Rendszer",
      },
      {
        date: "2026. nov. 25. 09:00",
        title: "Visszaigazolva – Időpontegyeztetés",
        detail: "Lefoglalt interjú: 2026. nov. 27. 10:00.",
        actor: "Munkavállaló",
      },
      {
        date: "2026. nov. 27. 10:30",
        title: "Interjú elmaradt / Megjegyzéssel lezárva",
        detail: "HR rögzítette: A jelölt előzetes jelzés nélkül nem jelent meg az interjún.",
        actor: "HR",
      },
    ],
  },
  // 7. Másik jelölt a GreenTech Senior Product Designer pozícióra (Elutasítva kötelező HR indoklással)
  {
    id: "app-107",
    jobId: "job-1",
    candidateId: "cand-bence",
    candidateName: "Molnár Bence",
    candidateRole: "Junior Graphic & Web Designer",
    candidateEmail: "molnar.bence@pelda.hu",
    candidatePhone: "+36 20 319 5542",
    candidateLocation: "Pécs",
    candidateExperienceYears: 1,
    candidateSkills: ["Photoshop", "Illustrator", "Figma alapok", "WordPress"],
    candidateBio: "Grafikai tervezésből érkező pályakezdő webdesigner.",
    status: "rejected",
    appliedAt: "2026. nov. 25. 18:00",
    updatedAt: "2026. nov. 26. 14:15",
    aiMatchScore: 44,
    aiStrengths: ["Lelkes vizuális és tipográfiai alapok"],
    aiMissingSkills: [
      "4-5 év Senior SaaS terméktervezői tapasztalat",
      "Design System architektúra és React komponens-ismeret",
    ],
    aiExperienceFit: "Junior profil (a pozíció Senior szintű tapasztalatot igényel)",
    hrRejectionReason:
      "Köszönjük a pályázatodat és a szép grafikai portfóliót! Ehhez a Senior pozícióhoz most legalább 4 év komplex SaaS terméktervezői és React Design System tapasztalatra van szükségünk, ezért most tapasztaltabb jelöltekkel lépünk tovább.",
    timeline: [
      {
        date: "2026. nov. 25. 18:00",
        title: "Beérkezett",
        detail: "Pályázat beérkezett.",
        actor: "Rendszer",
      },
      {
        date: "2026. nov. 26. 14:15",
        title: "Elutasítva (Szakmai HR visszajelzéssel)",
        detail: "A HR részletes, építő indoklással zárta le a pályázatot 24 órán belül.",
        actor: "HR",
      },
    ],
  },
  // 8. Jelölt a GreenTech Full-Stack fejlesztő pozícióra (Beérkezett - 93% AI)
  {
    id: "app-108",
    jobId: "job-2",
    candidateId: "cand-david",
    candidateName: "Kiss Dávid",
    candidateRole: "Full-Stack TypeScript Engineer",
    candidateEmail: "kiss.david@pelda.hu",
    candidatePhone: "+36 30 912 4401",
    candidateLocation: "Debrecen (Távmunka)",
    candidateExperienceYears: 5,
    candidateSkills: ["React", "TypeScript", "Node.js", "PostgreSQL", "Supabase", "GraphQL", "Docker"],
    candidateBio:
      "5 év Full-Stack fejlesztői tapasztalat skálázható TypeScript/React és Node.js/PostgreSQL rendszerek építésében.",
    status: "received",
    appliedAt: "2026. nov. 29. 08:30",
    updatedAt: "2026. nov. 29. 08:30",
    aiMatchScore: 93,
    aiStrengths: [
      "Teljes technológiai stack egyezés: React, TypeScript, Node.js és PostgreSQL/Supabase",
      "5 év releváns távmunkás fejlesztői rutin",
    ],
    aiMissingSkills: ["Nincs kritikus hiányzó készség"],
    aiExperienceFit: "Kiváló illeszkedés (azonnal interjúztatható)",
    timeline: [
      {
        date: "2026. nov. 29. 08:30",
        title: "Beérkezett",
        detail: "Új jelentkezés érkezett a rendszerbe.",
        actor: "Rendszer",
      },
    ],
  },
];

export const INITIAL_NOTIFICATIONS: NotificationLog[] = [
  {
    id: "notif-1",
    recipientRole: "candidate",
    recipientName: "Kovács Anna",
    recipientEmail: "kovacs.anna@clearjob-demo.hu",
    subject: "🎉 Sikeres továbbjutás és interjúmeghívás – GreenTech Solutions Kft.",
    message:
      "A GreenTech Solutions Kft. (Senior Product Designer) pályázatod státusza „Visszaigazolva – Időpontegyeztetés” állapotra változott.",
    emailBodyHtml: `Kedves Kovács Anna!\n\nÖrömmel értesítünk, hogy a GreenTech Solutions Kft. „Senior Product Designer (Design System & SaaS)” pozíciójára beadott pályázatod sikeresen továbbjutott a szakmai interjú körbe!\n\n• AI Illeszkedési pontszámod: 96%\n• Jelenlegi státusz: Visszaigazolva – Időpontegyeztetés\n• Választott időpont: 2026. dec. 3. (csütörtök) 14:00 – 14:45\n\nA ClearJob transzparencia-garanciája alapján az interjú után legfeljebb 3 munkanapon belül írásos visszajelzést kapsz.\n\nÜdvözlettel,\nClearJob Transzparens Toborzási Rendszer`,
    createdAt: "Tegnap 14:20",
    read: false,
    type: "interview",
  },
  {
    id: "notif-2",
    recipientRole: "employer",
    recipientName: "Szabó Gábor (HR – GreenTech Solutions)",
    recipientEmail: "hr@greentech-demo.hu",
    subject: "🤖 Új, 93%-os AI egyezésű jelentkező érkezett: Kiss Dávid (Full-Stack Fejlesztő)",
    message:
      "Kiss Dávid jelentkezett a Full-Stack TypeScript / React Fejlesztő pozícióra. AI Egyezési Pontszám: 93%.",
    emailBodyHtml: `Kedves Szabó Gábor!\n\nÚj pályázat érkezett a „Full-Stack TypeScript / React Fejlesztő” hirdetésre.\n\n• Jelölt: Kiss Dávid (5 év tapasztalat)\n• AI Egyezési Pontszám: 93% (Kiemelkedő illeszkedés)\n• Fő erősségek: React, TypeScript, Node.js, PostgreSQL, Supabase\n\nKérjük, a vállalt 3 munkanapos válaszadási garancián belül tekintsd át a jelölt kártyáját a Kanban táblán!\n\nÜdvözlettel,\nClearJob AI ATS Asszisztens`,
    createdAt: "Ma 08:30",
    read: false,
    type: "new_application",
  },
  {
    id: "notif-3",
    recipientRole: "both",
    recipientName: "Danube Horizont Kft. & Kovács Anna",
    recipientEmail: "compliance@clearjob.hu",
    subject: "⚠️ Transzparencia jegyzőkönyv: Elmaradt interjú rögzítve (Danube Horizont Kft.)",
    message:
      "Kovács Anna jelezte, hogy a Danube Horizont Kft. nem jelent meg az egyeztetett interjún. A cég megbízhatósági rátája 76%-ra csökkent.",
    emailBodyHtml: `ClearJob Transzparencia Jegyzőkönyv\n\nÉrintett pozíció: Vállalati Pénzügyi Elemző & Controller (Danube Horizont Logisztika Kft.)\nBejelentő: Kovács Anna (Munkavállaló)\nEsemény: A munkáltató képviselője nem jelent meg a 2026. nov. 24. 15:00-ra visszaigazolt interjún, és nem küldött visszajelzést.\n\nKövetkezmény:\n1. A jelentkezés „Interjú elmaradt / Megjegyzéssel lezárva” státuszt kapott.\n2. A munkáltató nyilvános Megbízhatósági rátája 76%-ra módosult az állásbörzén.`,
    createdAt: "2026. nov. 24.",
    read: true,
    type: "no_show",
  },
];

