import { supabase } from "./supabase";
import type {
  ApplicationItem,
  ApplicationStatus,
  CandidateProfile,
  JobPosting,
  NotificationLog,
} from "../data/mockData";
import type { PersonalityProfile } from "./personality";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

export const formatHuDate = (iso?: string | null): string => {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("hu-HU", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
};

export interface ProfileRow {
  id: string;
  role: "candidate" | "employer";
  name: string;
  email: string;
  phone: string | null;
  location: string | null;
  title: string | null;
  experience_years: number | null;
  expected_salary: string | null;
  skills: string[] | null;
  bio: string | null;
  cv_path: string | null;
  experience_history: CandidateProfile["experienceHistory"] | null;
  general_motivation?: string | null;
  work_likes?: string | null;
  work_dislikes?: string | null;
  personality_profile?: PersonalityProfile | null;
  company_name: string | null;
  company_logo_text: string | null;
  reliability_rate: number | null;
  reliability_incidents: number | null;
}

// ---------- JOBS ----------
export const JOB_SELECT =
  "*, employer:profiles!jobs_employer_id_fkey(reliability_rate, reliability_incidents)";

export function rowToJob(r: Row): JobPosting {
  return {
    id: r.id,
    employerId: r.employer_id,
    title: r.title ?? "",
    company: r.company ?? "",
    companyLogoText: r.company_logo_text || (r.company ?? "").slice(0, 2).toUpperCase(),
    location: r.location ?? "",
    workMode: r.work_mode ?? "Hibrid",
    experienceLevel: r.experience_level ?? undefined,
    salaryRange: r.salary_range ?? "",
    salaryMin: r.salary_min ?? 0,
    salaryMax: r.salary_max ?? 0,
    avgResponseTime: `${r.feedback_guarantee_days ?? 3} munkanapon belül`,
    reliabilityRate: r.employer?.reliability_rate ?? 100,
    reliabilityIncidents: r.employer?.reliability_incidents ?? 0,
    feedbackGuaranteeDays: r.feedback_guarantee_days ?? 3,
    postedAt: formatHuDate(r.created_at),
    isClosed: !!r.is_closed,
    description: r.description ?? "",
    requirements: r.requirements ?? [],
    benefits: r.benefits ?? [],
    availableSlots: r.available_slots ?? [],
    packageTier: r.package_tier ?? undefined,
    screeningQuestions: Array.isArray(r.screening_questions) ? r.screening_questions : [],
  };
}

export function jobToRow(j: Partial<JobPosting>): Row {
  const r: Row = {};
  if (j.title !== undefined) r.title = j.title;
  if (j.company !== undefined) r.company = j.company;
  if (j.companyLogoText !== undefined) r.company_logo_text = j.companyLogoText;
  if (j.location !== undefined) r.location = j.location;
  if (j.workMode !== undefined) r.work_mode = j.workMode;
  if (j.experienceLevel !== undefined) r.experience_level = j.experienceLevel;
  if (j.salaryRange !== undefined) r.salary_range = j.salaryRange;
  if (j.salaryMin !== undefined) r.salary_min = j.salaryMin;
  if (j.salaryMax !== undefined) r.salary_max = j.salaryMax;
  if (j.feedbackGuaranteeDays !== undefined) r.feedback_guarantee_days = j.feedbackGuaranteeDays;
  if (j.isClosed !== undefined) r.is_closed = j.isClosed;
  if (j.description !== undefined) r.description = j.description;
  if (j.requirements !== undefined) r.requirements = j.requirements;
  if (j.benefits !== undefined) r.benefits = j.benefits;
  if (j.availableSlots !== undefined) r.available_slots = j.availableSlots;
  if (j.packageTier !== undefined) r.package_tier = j.packageTier;
  if (j.screeningQuestions !== undefined) r.screening_questions = j.screeningQuestions;
  return r;
}

// ---------- APPLICATIONS ----------
export const APP_SELECT =
  "*, candidate:profiles!applications_candidate_id_fkey(name, title, email, phone, location, experience_years, skills, bio, cv_path, general_motivation, work_likes, work_dislikes, personality_profile)";

const APP_SELECT_FALLBACK =
  "*, candidate:profiles!applications_candidate_id_fkey(name, title, email, phone, location, experience_years, skills, bio, cv_path)";

export function rowToApp(r: Row): ApplicationItem {
  const c = r.candidate ?? {};
  return {
    id: r.id,
    jobId: r.job_id,
    candidateId: r.candidate_id,
    candidateName: c.name ?? "",
    candidateRole: c.title ?? "",
    candidateEmail: c.email ?? "",
    candidatePhone: c.phone ?? "",
    candidateLocation: c.location ?? "",
    candidateExperienceYears: c.experience_years ?? 0,
    candidateSkills: c.skills ?? [],
    candidateBio: c.bio ?? "",
    status: (r.status ?? "received") as ApplicationStatus,
    appliedAt: formatHuDate(r.applied_at),
    updatedAt: formatHuDate(r.updated_at),
    aiMatchScore: r.ai_match_score ?? 0,
    aiStrengths: r.ai_strengths ?? [],
    aiMissingSkills: r.ai_missing_skills ?? [],
    aiExperienceFit: r.ai_experience_fit ?? "",
    selectedInterviewSlot: r.selected_interview_slot ?? undefined,
    hrRejectionReason: r.hr_rejection_reason ?? undefined,
    noShowReportedBy: r.no_show_reported_by ?? undefined,
    noShowReason: r.no_show_reason ?? undefined,
    candidateInternalWarning: r.candidate_internal_warning ?? undefined,
    candidateCvPath: c.cv_path ?? undefined,
    candidateGeneralMotivation: c.general_motivation ?? "",
    candidateWorkLikes: c.work_likes ?? "",
    candidateWorkDislikes: c.work_dislikes ?? "",
    candidatePersonalityProfile: c.personality_profile ?? null,
    screeningAnswers: Array.isArray(r.screening_answers) ? r.screening_answers : [],
    timeline: Array.isArray(r.timeline) ? r.timeline : [],
  };
}

export function appToRow(a: Partial<ApplicationItem>): Row {
  const r: Row = { updated_at: new Date().toISOString() };
  if (a.status !== undefined) r.status = a.status;
  if (a.aiMatchScore !== undefined) r.ai_match_score = a.aiMatchScore;
  if (a.aiStrengths !== undefined) r.ai_strengths = a.aiStrengths;
  if (a.aiMissingSkills !== undefined) r.ai_missing_skills = a.aiMissingSkills;
  if (a.aiExperienceFit !== undefined) r.ai_experience_fit = a.aiExperienceFit;
  if (a.selectedInterviewSlot !== undefined) r.selected_interview_slot = a.selectedInterviewSlot;
  if (a.hrRejectionReason !== undefined) r.hr_rejection_reason = a.hrRejectionReason;
  if (a.noShowReportedBy !== undefined) r.no_show_reported_by = a.noShowReportedBy;
  if (a.noShowReason !== undefined) r.no_show_reason = a.noShowReason;
  if (a.candidateInternalWarning !== undefined)
    r.candidate_internal_warning = a.candidateInternalWarning;
  if (a.screeningAnswers !== undefined) r.screening_answers = a.screeningAnswers;
  if (a.timeline !== undefined) r.timeline = a.timeline;
  return r;
}

// ---------- NOTIFICATIONS ----------
export function rowToNotif(
  r: Row,
  me: { role: "candidate" | "employer"; name: string; email: string }
): NotificationLog {
  return {
    id: r.id,
    recipientRole: me.role,
    recipientName: me.name,
    recipientEmail: me.email,
    subject: r.subject ?? "",
    message: r.message ?? "",
    emailBodyHtml: r.email_body ?? "",
    createdAt: formatHuDate(r.created_at),
    read: !!r.read,
    type: (r.type ?? "status_change") as NotificationLog["type"],
  };
}

// ---------- PROFILES ----------
export function cvNameFromPath(path?: string | null): string {
  if (!path) return "";
  const base = path.split("/").pop() ?? path;
  return base.replace(/^\d{10,}_/, "");
}

export function profileToCandidate(p: ProfileRow, warnings: string[] = []): CandidateProfile {
  return {
    id: p.id,
    name: p.name ?? "",
    title: p.title ?? "",
    email: p.email ?? "",
    phone: p.phone ?? "",
    location: p.location ?? "",
    experienceYears: p.experience_years ?? 0,
    expectedSalary: p.expected_salary ?? "",
    skills: p.skills ?? [],
    bio: p.bio ?? "",
    cvFileName: cvNameFromPath(p.cv_path) || "Nincs feltöltött önéletrajz",
    reliabilityBadge:
      warnings.length > 0
        ? `Figyelmeztetés: ${warnings.length} igazolt elmaradt interjú`
        : "100% Megbízható Jelölt",
    internalWarnings: warnings,
    experienceHistory: Array.isArray(p.experience_history) ? p.experience_history : [],
    generalMotivation: p.general_motivation ?? "",
    workLikes: p.work_likes ?? "",
    workDislikes: p.work_dislikes ?? "",
    personalityProfile: p.personality_profile ?? null,
  };
}

export function candidateToProfileRow(c: CandidateProfile, includeExtended = true): Row {
  const base: Row = {
    name: c.name,
    title: c.title,
    phone: c.phone,
    location: c.location,
    experience_years: c.experienceYears,
    expected_salary: c.expectedSalary,
    skills: c.skills,
    bio: c.bio,
    experience_history: c.experienceHistory,
  };
  if (includeExtended) {
    base.general_motivation = c.generalMotivation ?? "";
    base.work_likes = c.workLikes ?? "";
    base.work_dislikes = c.workDislikes ?? "";
    base.personality_profile = c.personalityProfile ?? null;
  }
  return base;
}

// ---------- QUERIES ----------
export async function fetchProfile(uid: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
  if (error) console.error(error);
  return (data as ProfileRow) ?? null;
}

export async function fetchJobs(): Promise<JobPosting[]> {
  const { data, error } = await supabase
    .from("jobs")
    .select(JOB_SELECT)
    .order("created_at", { ascending: false });
  if (error) {
    console.error(error);
    return [];
  }
  return (data ?? []).map(rowToJob);
}

export async function fetchApplications(): Promise<ApplicationItem[]> {
  let { data, error } = await supabase
    .from("applications")
    .select(APP_SELECT)
    .order("applied_at", { ascending: false });
  if (error) {
    const retry = await supabase
      .from("applications")
      .select(APP_SELECT_FALLBACK)
      .order("applied_at", { ascending: false });
    data = retry.data;
    error = retry.error;
  }
  if (error) {
    console.error(error);
    return [];
  }
  return (data ?? []).map(rowToApp);
}

export async function fetchNotifications(uid: string): Promise<Row[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("recipient_id", uid)
    .order("created_at", { ascending: false });
  if (error) {
    console.error(error);
    return [];
  }
  return data ?? [];
}

export async function insertNotifications(
  rows: {
    recipient_id: string;
    subject: string;
    message: string;
    email_body: string;
    type: string;
  }[]
) {
  if (rows.length === 0) return;
  const { error } = await supabase.from("notifications").insert(rows);
  if (error) console.error("Értesítés mentése sikertelen:", error);
}

export async function uploadCv(uid: string, file: File): Promise<string | null> {
  const safe = file.name.replace(/[^\w.\-]+/g, "_");
  const path = `${uid}/${Date.now()}_${safe}`;
  const { error } = await supabase.storage.from("cvs").upload(path, file, { upsert: true });
  if (error) {
    console.error(error);
    return null;
  }
  await supabase.from("profiles").update({ cv_path: path }).eq("id", uid);
  return path;
}

export async function getCvSignedUrl(cvPath: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from("cvs").createSignedUrl(cvPath, 300);
  if (error) {
    console.error(error);
    return null;
  }
  return data?.signedUrl ?? null;
}

export function translateAuthError(msg: string, lang: "en" | "hu" = "hu"): string {
  const m = msg.toLowerCase();
  if (lang === "en") {
    if (m.includes("invalid login credentials")) return "Incorrect email or password.";
    if (m.includes("email not confirmed"))
      return "Your email address is not confirmed yet. Please click the link in the confirmation email.";
    if (m.includes("already registered") || m.includes("already been registered"))
      return "This email address is already registered. Please sign in!";
    if (m.includes("password should be at least")) return "The password must be at least 6 characters long.";
    if (m.includes("rate limit")) return "Too many attempts. Please try again in a few minutes.";
    if (m.includes("invalid") && m.includes("email")) return "Invalid email address.";
    return `An error occurred: ${msg}`;
  }
  if (m.includes("invalid login credentials")) return "Hibás e-mail cím vagy jelszó.";
  if (m.includes("email not confirmed"))
    return "Az e-mail címed még nincs megerősítve. Kérjük, kattints a megerősítő levélben kapott linkre.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Ezzel az e-mail címmel már regisztráltak. Jelentkezz be!";
  if (m.includes("password should be at least"))
    return "A jelszónak legalább 6 karakter hosszúnak kell lennie.";
  if (m.includes("rate limit")) return "Túl sok próbálkozás. Kérjük, próbáld újra néhány perc múlva.";
  if (m.includes("invalid") && m.includes("email")) return "Érvénytelen e-mail cím.";
  return `Hiba történt: ${msg}`;
}

