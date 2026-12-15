import React, { useState, useMemo, useEffect, useRef } from "react";
import { useLang, LangSwitcher } from "./i18n";
import {
  Briefcase,
  Search,
  MapPin,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Bell,
  Mail,
  CheckCircle2,
  Calendar,
  User,
  Building2,
  ArrowRight,
  Plus,
  FileText,
  Award,
  CreditCard,
  Check,
  X,
  LogIn,
  UserPlus,
  LogOut,
  Upload,
  Lock,
  RotateCcw,
} from "lucide-react";
import {
  ApplicationItem,
  ApplicationStatus,
  CandidateProfile,
  JobPosting,
  NotificationLog,
  getStatusConfig,
  type EnterIntent,
} from "./types/models";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import {
  APP_SELECT,
  JOB_SELECT,
  appToRow,
  candidateToProfileRow,
  fetchApplications,
  fetchJobs,
  fetchNotifications,
  fetchProfile,
  getCvSignedUrl,
  insertNotifications,
  jobToRow,
  profileToCandidate,
  rowToApp,
  rowToJob,
  rowToNotif,
  translateAuthError,
  uploadCv,
  cvNameFromPath,
} from "./lib/db";
import {
  createDefaultBasicCriteria,
  basicCriteriaToQuestions,
  evaluateScreening,
  splitScreeningQuestions,
  type BasicCriteriaState,
  type ScreeningAnswer,
  type ScreeningQuestion,
} from "./lib/screening";
import ClearJobLogo from "./components/ClearJobLogo";
import ScreeningBuilder from "./components/ScreeningBuilder";
import ScreeningForm from "./components/ScreeningForm";
import PersonalityAssessment, { PersonalityProfileCard } from "./components/PersonalityAssessment";

type UserRole = "guest" | "candidate" | "employer";
type ActiveTab = "jobs" | "candidate" | "employer" | "pricing";

interface EmployerAccount {
  name: string;
  email: string;
  company: string;
  logoText: string;
  feedbackGuaranteeDays: number;
  reliabilityRate: number;
}

const EMPTY_EMPLOYER_ACCOUNT: EmployerAccount = {
  name: "",
  email: "",
  company: "",
  logoText: "",
  feedbackGuaranteeDays: 3,
  reliabilityRate: 100,
};

const EMPTY_CANDIDATE_PROFILE: CandidateProfile = {
  id: "",
  name: "",
  title: "",
  email: "",
  phone: "",
  location: "",
  experienceYears: 0,
  expectedSalary: "",
  skills: [],
  bio: "",
  cvFileName: "Nincs feltöltött önéletrajz",
  reliabilityBadge: "100% Megbízható Jelölt",
  internalWarnings: [],
  experienceHistory: [],
  generalMotivation: "",
  workLikes: "",
  workDislikes: "",
  personalityProfile: null,
};

const KANBAN_ORDER: ApplicationStatus[] = [
  "received",
  "ai_screening",
  "in_review",
  "confirmed",
  "rejected",
  "position_filled",
  "no_show",
];

interface AppProps {
  initialIntent?: EnterIntent | null;
  onIntentHandled?: () => void;
}

export default function App({ initialIntent = null, onIntentHandled }: AppProps) {
  const { tr, lang } = useLang();
  const STATUS_CONFIG_L = useMemo(() => getStatusConfig(lang), [lang]);
  const dateLocale = lang === "hu" ? "hu-HU" : "en-GB";
  const workModeLabel = (m: string) =>
    lang === "hu" ? m : ({ Távmunka: "Remote", Hibrid: "Hybrid", Irodai: "On-site" } as Record<string, string>)[m] ?? m;
  const cvLabel = (n: string) =>
    lang === "en" && n === "Nincs feltöltött önéletrajz" ? "No CV uploaded" : n;
  const reliabilityBadgeLabel = (warnCount: number) =>
    warnCount > 0
      ? tr({ en: `Warning: ${warnCount} verified missed interview(s)`, hu: `Figyelmeztetés: ${warnCount} igazolt elmaradt interjú` })
      : tr({ en: "100% Reliable Candidate", hu: "100% Megbízható Jelölt" });
  const actorLabel = (a: string) =>
    lang === "hu"
      ? a === "AI Asszisztens"
        ? "Előszűrő rendszer"
        : a
      : ({ Rendszer: "System", "AI Asszisztens": "Screening System", HR: "HR", Munkavállaló: "Candidate" } as Record<string, string>)[a] ?? a;
  // Auth + Core Data State (Supabase)
  const [session, setSession] = useState<Session | null>(null);
  const uid = session?.user.id ?? null;
  const [userRole, setUserRole] = useState<UserRole>("guest");
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("jobs");
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [candidateProfile, setCandidateProfile] =
    useState<CandidateProfile>(EMPTY_CANDIDATE_PROFILE);
  const [employerAccount, setEmployerAccount] = useState<EmployerAccount>(EMPTY_EMPLOYER_ACCOUNT);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);

  const loadedUidRef = useRef<string | null>(null);
  const skipProfileSaveRef = useRef(true);
  const regCvFileRef = useRef<File | null>(null);

  // Auth Modal State (Login vs Register, Candidate vs Employer)
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authSelectedRole, setAuthSelectedRole] = useState<"candidate" | "employer">(
    "candidate"
  );
  const [pendingApplyJob, setPendingApplyJob] = useState<JobPosting | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);

  // Login Form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Registration Form
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  // Candidate specific reg fields
  const [regExpYears, setRegExpYears] = useState(0);
  const [regSalary, setRegSalary] = useState("");
  const [regSkillsText, setRegSkillsText] = useState("");
  const [regCvFileName, setRegCvFileName] = useState("");
  // Employer specific reg fields
  const [regCompanyName, setRegCompanyName] = useState("");
  const [regGuaranteeDays, setRegGuaranteeDays] = useState(3);

  // UI & Filter state (Public Job Board)
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("Összes");
  const [workModeFilter, setWorkModeFilter] = useState("Összes");
  const [minSalaryFilter, setMinSalaryFilter] = useState<number>(0);
  const [selectedJobDetail, setSelectedJobDetail] = useState<JobPosting | null>(null);
  const [screeningDraftAnswers, setScreeningDraftAnswers] = useState<Record<string, string>>({});
  const [screeningMissingIds, setScreeningMissingIds] = useState<string[]>([]);
  const [screeningFailed, setScreeningFailed] = useState<ScreeningAnswer[]>([]);

  // Candidate Dashboard state
  const [candidateSubTab, setCandidateSubTab] = useState<"applications" | "profile">(
    "applications"
  );
  const [newSkillInput, setNewSkillInput] = useState("");
  const [reportModalApp, setReportModalApp] = useState<ApplicationItem | null>(null);
  const [reportReasonType, setReportReasonType] = useState<"no_show" | "no_feedback">("no_show");
  const [reportCustomNote, setReportCustomNote] = useState("");

  // Employer / HR ATS state
  const [selectedEmployerJobId, setSelectedEmployerJobId] = useState<string>("");
  const [employerViewMode, setEmployerViewMode] = useState<"kanban" | "candidate_list" | "jobs_manage">(
    "kanban"
  );
  const [draggedAppId, setDraggedAppId] = useState<string | null>(null);
  const [selectedCandidateModal, setSelectedCandidateModal] = useState<ApplicationItem | null>(
    null
  );
  const [cvOpeningId, setCvOpeningId] = useState<string | null>(null);

  // HR Mandatory Rejection Modal
  const [rejectModalApp, setRejectModalApp] = useState<ApplicationItem | null>(null);
  const [rejectionReasonText, setRejectionReasonText] = useState("");

  // Job Post Creation / Edit + Payment Modal
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobPosting | null>(null);
  const [jobForm, setJobForm] = useState({
    title: "",
    company: employerAccount.company,
    location: "Budapest",
    workMode: "Hibrid" as "Távmunka" | "Hibrid" | "Irodai",
    salaryMinText: "",
    salaryMaxText: "",
    salaryCurrency: "Ft" as "Ft" | "EUR",
    description: "",
    requirementsText: "",
    benefitsText: "",
    packageTier: "Pro Transparent ATS (59 900 Ft)",
    basicCriteria: createDefaultBasicCriteria() as BasicCriteriaState,
    customQuestions: [] as ScreeningQuestion[],
  });

  // Notifications Drawer & Email Preview Modal
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [previewEmailNotif, setPreviewEmailNotif] = useState<NotificationLog | null>(null);
  const [toastBanner, setToastBanner] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastBanner(msg);
    setTimeout(() => {
      setToastBanner((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  // Insert notification rows (→ DB webhook → e-mail). Local list only shows own notifications.
  const pushNotification = (
    notif: Omit<NotificationLog, "id" | "createdAt" | "read">,
    recipientIds: (string | null | undefined)[]
  ) => {
    const ids = Array.from(new Set(recipientIds.filter((x): x is string => !!x)));
    void insertNotifications(
      ids.map((id) => ({
        recipient_id: id,
        subject: notif.subject,
        message: notif.message,
        email_body: notif.emailBodyHtml,
        type: notif.type,
      }))
    );
    if (uid && ids.includes(uid)) {
      setNotifications((prev) => [
        { ...notif, id: `local-${Date.now()}`, createdAt: tr({ en: "Just now", hu: "Épp most" }), read: false },
        ...prev,
      ]);
    }
  };

  // ---------- AUTH / DATA LOADING ----------
  const resetUserState = () => {
    setUserRole("guest");
    setProfileLoaded(false);
    setApplications([]);
    setNotifications([]);
    skipProfileSaveRef.current = true;
    setCandidateProfile(EMPTY_CANDIDATE_PROFILE);
    setEmployerAccount(EMPTY_EMPLOYER_ACCOUNT);
  };

  const loadUserData = async (s: Session) => {
    try {
      const u = s.user;
    let p = await fetchProfile(u.id);
    if (!p) {
      showToast(tr({ en: "Your profile could not be found. Please contact customer support.", hu: "A profilod nem található. Kérjük, vedd fel a kapcsolatot az ügyfélszolgálattal." }));
      return;
    }
    const meta = (u.user_metadata ?? {}) as Record<string, unknown>;

    // Regisztrációkor megadott jelölti extra mezők mentése (egyszer, ha még üres)
    const hasRegMeta =
      (Number(meta.experience_years) || 0) > 0 ||
      Boolean(typeof meta.expected_salary === "string" && meta.expected_salary.trim()) ||
      (Array.isArray(meta.skills) && meta.skills.length > 0);
    if (
      p.role === "candidate" &&
      !p.experience_years &&
      !p.expected_salary &&
      (!p.skills || p.skills.length === 0) &&
      hasRegMeta
    ) {
      const patch = {
        experience_years: Number(meta.experience_years) || 0,
        expected_salary: String(meta.expected_salary ?? ""),
        skills: Array.isArray(meta.skills) ? (meta.skills as string[]) : [],
      };
      const { error } = await supabase.from("profiles").update(patch).eq("id", u.id);
      if (!error) p = { ...p, ...patch };
    }
    if (p.role === "employer" && !p.company_logo_text && p.company_name) {
      const logo = p.company_name.slice(0, 2).toUpperCase();
      await supabase.from("profiles").update({ company_logo_text: logo }).eq("id", u.id);
      p = { ...p, company_logo_text: logo };
    }
    // Regisztrációnál kiválasztott CV feltöltése, ha még ebben a böngészőben van
    if (p.role === "candidate" && regCvFileRef.current) {
      const path = await uploadCv(u.id, regCvFileRef.current);
      regCvFileRef.current = null;
      if (path) p = { ...p, cv_path: path };
    }

    const [apps, notifRows] = await Promise.all([
      fetchApplications(),
      fetchNotifications(u.id),
    ]);
    setApplications(apps);

    const fdays = Number(meta.feedback_guarantee_days) || 3;
    if (p.role === "candidate") {
      const warnings = apps
        .filter((a) => a.candidateId === u.id && a.candidateInternalWarning)
        .map((a) => a.candidateInternalWarning as string);
      skipProfileSaveRef.current = true;
      setCandidateProfile(profileToCandidate(p, warnings));
    } else {
      setEmployerAccount({
        name: p.name,
        email: p.email,
        company: p.company_name ?? "",
        logoText: p.company_logo_text ?? "",
        feedbackGuaranteeDays: fdays,
        reliabilityRate: p.reliability_rate ?? 100,
      });
      setJobForm((prev) => ({ ...prev, company: p!.company_name ?? "" }));
    }
    const me = { role: p.role, name: p.name, email: p.email };
    setNotifications(notifRows.map((r) => rowToNotif(r, me)));
    setUserRole(p.role);
    setProfileLoaded(true);

    // Üdvözlő értesítés (egyszer)
    if (!meta.welcome_sent) {
      if (p.role === "candidate") {
        pushNotificationFor(u.id, me, {
          recipientRole: "candidate",
          recipientName: p.name,
          recipientEmail: p.email,
          subject: tr({ en: "Welcome to ClearJob! Your profile is ready", hu: "Üdvözlünk a ClearJobon! A profilod elkészült" }),
          message: tr({ en: `Registration successful (${p.name}). You can now answer concrete role questions and track applications in real time!`, hu: `Sikeres regisztráció (${p.name}). Mostantól konkrét kérdések alapján, valós idejű követéssel jelentkezhetsz!` }),
          emailBodyHtml: lang === "en" ? `Dear ${p.name},\n\nThank you for registering on ClearJob.hu, the 100% transparent job platform!\n\n${p.title ? `• Headline: ${p.title}\n` : ""}• Uploaded CV: ${cvNameFromPath(p.cv_path) || "none yet"}\n• Skills: ${(p.skills ?? []).join(", ")}\n\nOn ClearJob there is no keyword-based CV rejection — you answer concrete questions from employers and track your application in real time.\n\nBest regards,\nThe ClearJob Team` : `Kedves ${p.name}!\n\nKöszönjük, hogy regisztráltál a ClearJob.hu 100%-ban transzparens állásportálra!\n\n${p.title ? `• Bemutatkozás: ${p.title}\n` : ""}• Feltöltött önéletrajz: ${cvNameFromPath(p.cv_path) || "még nincs"}\n• Készségek: ${(p.skills ?? []).join(", ")}\n\nA ClearJobon nincs kulcsszavas CV-kiszórás — konkrét kérdésekre adott válaszaid alapján kerülsz a HR elé, és valós időben követheted a folyamatot.\n\nÜdvözlettel,\nClearJob Csapat`,
          type: "status_change",
        });
      } else {
        pushNotificationFor(u.id, me, {
          recipientRole: "employer",
          recipientName: `${p.name} (${p.company_name})`,
          recipientEmail: p.email,
          subject: tr({ en: `Employer ATS account activated: ${p.company_name}`, hu: `Munkáltatói ATS fiók aktiválva: ${p.company_name}` }),
          message: tr({ en: `Employer registration successful. Starting reliability rate: 100% (committed response time: ${fdays} business days).`, hu: `Sikeres munkáltatói regisztráció. Induló Megbízhatósági ráta: 100% (Vállalt válaszidő: ${fdays} munkanap).` }),
          emailBodyHtml: lang === "en" ? `Dear ${p.name},\n\nWelcome, ${p.company_name} team, to the ClearJob.hu Transparent ATS!\n\n• Committed feedback guarantee: ${fdays} business days\n• Starting company reliability rate: 100%\n\nOn the Employer dashboard you can now publish your first transparent job posting with custom pre-screening questions.\n\nBest regards,\nThe ClearJob B2B Team` : `Kedves ${p.name}!\n\nÜdvözöljük a(z) ${p.company_name} csapatát a ClearJob.hu Transzparens ATS rendszerében!\n\n• Vállalt visszajelzési garancia: ${fdays} munkanap\n• Induló Céges Megbízhatósági ráta: 100%\n\nA Munkáltatói vezérlőpulton mostantól feladhatja első transzparens álláshirdetését egyedi előszűrő kérdésekkel.\n\nÜdvözlettel,\nClearJob B2B Csapat`,
          type: "status_change",
        });
      }
      await supabase.auth.updateUser({ data: { welcome_sent: true } });
    }
    } finally {
      setAuthReady(true);
    }
  };

  // Variant used during loading (uid state may not be set yet)
  const pushNotificationFor = (
    recipientId: string,
    _me: { role: string; name: string; email: string },
    notif: Omit<NotificationLog, "id" | "createdAt" | "read">
  ) => {
    void insertNotifications([
      {
        recipient_id: recipientId,
        subject: notif.subject,
        message: notif.message,
        email_body: notif.emailBodyHtml,
        type: notif.type,
      },
    ]);
    setNotifications((prev) => [
      { ...notif, id: `local-${Date.now()}`, createdAt: tr({ en: "Just now", hu: "Épp most" }), read: false },
      ...prev,
    ]);
  };

  useEffect(() => {
    fetchJobs().then((list) => {
      setJobs(list);
      setJobsLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (!s) {
        loadedUidRef.current = null;
        resetUserState();
        setAuthReady(true);
        return;
      }
      if (loadedUidRef.current === s.user.id) return;
      loadedUidRef.current = s.user.id;
      // supabase-js ajánlás: ne hívjunk await-et közvetlenül a callbackben
      setTimeout(() => {
        void loadUserData(s);
      }, 0);
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Route direct landing-page intents to the exact registration/login/package view
  useEffect(() => {
    if (!authReady || !initialIntent) return;
    if (initialIntent.action === "jobs") {
      setActiveTab("jobs");
    } else if (initialIntent.action === "login") {
      if (userRole !== "guest") {
        setActiveTab(userRole);
      } else {
        setAuthMode("login");
        if (initialIntent.role) setAuthSelectedRole(initialIntent.role);
        setAuthModalOpen(true);
      }
    } else if (initialIntent.action === "register") {
      const role = initialIntent.role ?? "candidate";
      if (userRole === "employer" && role === "employer") {
        setActiveTab("employer");
        if (initialIntent.packageTier) {
          setEditingJob(null);
          setJobForm({
            title: "",
            company: employerAccount.company,
            location: "Budapest",
            workMode: "Hibrid",
            salaryMinText: "",
            salaryMaxText: "",
            salaryCurrency: "Ft",
            description: "",
            requirementsText: "",
            benefitsText: "",
            packageTier: initialIntent.packageTier,
            basicCriteria: createDefaultBasicCriteria(),
            customQuestions: [],
          });
          setJobModalOpen(true);
        }
      } else if (userRole === "candidate" && role === "candidate") {
        setActiveTab("candidate");
      } else {
        setAuthMode("register");
        setAuthSelectedRole(role);
        setAuthModalOpen(true);
      }
    }
    onIntentHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, initialIntent]);

  // Jelölt profil automatikus mentése (debounce)
  useEffect(() => {
    if (!uid || userRole !== "candidate" || !profileLoaded) return;
    if (skipProfileSaveRef.current) {
      skipProfileSaveRef.current = false;
      return;
    }
    const t = setTimeout(async () => {
      let { error } = await supabase
        .from("profiles")
        .update(candidateToProfileRow(candidateProfile, true))
        .eq("id", uid);
      if (
        error &&
        /general_motivation|work_likes|work_dislikes|personality_profile/i.test(error.message)
      ) {
        const retry = await supabase
          .from("profiles")
          .update(candidateToProfileRow(candidateProfile, false))
          .eq("id", uid);
        error = retry.error;
        if (!error) {
          console.warn("Basic profile saved; run supabase/migration_profile_personality.sql to store motivation and personality profile.");
          showToast(
            tr({
              en: "Profile saved.",
              hu: "Profil mentve.",
            })
          );
          return;
        }
      }
      if (error) {
        showToast(
          tr({
            en: `Failed to save profile: ${error.message}`,
            hu: `Profil mentése sikertelen: ${error.message}`,
          })
        );
      }
    }, 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateProfile]);

  // Reset screening draft when opening a different job (keep draft while logging in for pendingApplyJob)
  useEffect(() => {
    if (selectedJobDetail && pendingApplyJob && selectedJobDetail.id === pendingApplyJob.id) {
      return;
    }
    setScreeningDraftAnswers({});
    setScreeningMissingIds([]);
    setScreeningFailed([]);
  }, [selectedJobDetail?.id, pendingApplyJob]);

  // Belépés után függőben lévő jelentkezés végrehajtása
  useEffect(() => {
    if (profileLoaded && userRole === "candidate" && pendingApplyJob) {
      const job = pendingApplyJob;
      setPendingApplyJob(null);
      void handleApplyToJob(job);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileLoaded, userRole, pendingApplyJob]);

  // Munkáltató saját hirdetései
  const myJobs = useMemo(
    () => (uid ? jobs.filter((j) => j.employerId === uid) : []),
    [jobs, uid]
  );
  useEffect(() => {
    if (!myJobs.find((j) => j.id === selectedEmployerJobId)) {
      setSelectedEmployerJobId(myJobs[0]?.id ?? "");
    }
  }, [myJobs, selectedEmployerJobId]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setActiveTab("jobs");
    showToast(tr({ en: "You have signed out.", hu: "Sikeresen kijelentkeztél." }));
  };

  const persistApp = async (id: string, patch: Partial<ApplicationItem>) => {
    const { error } = await supabase.from("applications").update(appToRow(patch)).eq("id", id);
    if (error) {
      showToast(tr({ en: `Save error: ${error.message}`, hu: `Mentési hiba: ${error.message}` }));
      fetchApplications().then(setApplications);
    }
  };

  const applyLocalAppPatch = (id: string, patch: Partial<ApplicationItem>) => {
    setApplications((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: tr({ en: "Just now", hu: "Épp most" }) } : a))
    );
  };

  const handleOpenCandidateCv = async (app: ApplicationItem) => {
    if (!app.candidateCvPath) {
      showToast(tr({ en: "This candidate has not uploaded a CV file yet.", hu: "A jelölt még nem töltött fel önéletrajz fájlt." }));
      return;
    }
    setCvOpeningId(app.id);
    const url = await getCvSignedUrl(app.candidateCvPath);
    setCvOpeningId(null);
    if (!url) {
      showToast(
        tr({
          en: "Could not open CV right now. Please try again.",
          hu: "Nem sikerült megnyitni az önéletrajzot. Kérjük, próbáld újra.",
        })
      );
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  // Handle Login Submit
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthInfo(null);
    setAuthBusy(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPassword,
    });
    setAuthBusy(false);
    if (error) {
      setAuthError(translateAuthError(error.message, lang));
      return;
    }
    const role = data.user?.user_metadata?.role === "employer" ? "employer" : "candidate";
    setLoginPassword("");
    setAuthModalOpen(false);
    showToast(tr({ en: "Signed in successfully!", hu: "Sikeres bejelentkezés!" }));
    if (!(role === "candidate" && pendingApplyJob)) {
      setActiveTab(role);
    }
  };

  // Handle Registration Submit
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthInfo(null);
    const isCand = authSelectedRole === "candidate";
    const compName = regCompanyName.trim();
    if (!isCand && !compName) {
      setAuthError(tr({ en: "Please enter the company name!", hu: "Kérjük, add meg a vállalat nevét!" }));
      return;
    }
    if (regPassword.length < 6) {
      setAuthError(tr({ en: "The password must be at least 6 characters long.", hu: "A jelszónak legalább 6 karakter hosszúnak kell lennie." }));
      return;
    }
    const parsedSkills = regSkillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const email = regEmail.trim();
    setAuthBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password: regPassword,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          role: authSelectedRole,
          name: regName.trim(),
          company_name: isCand ? "" : compName,
          ...(isCand
            ? {
                experience_years: Number(regExpYears) || 0,
                expected_salary: regSalary.trim(),
                skills: parsedSkills,
              }
            : { feedback_guarantee_days: Number(regGuaranteeDays) || 3 }),
        },
      },
    });
    setAuthBusy(false);
    if (error) {
      setAuthError(translateAuthError(error.message, lang));
      return;
    }
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setAuthError(tr({ en: "This email address is already registered. Please sign in!", hu: "Ezzel az e-mail címmel már regisztráltak. Jelentkezz be!" }));
      setAuthMode("login");
      setLoginEmail(email);
      return;
    }
    setRegPassword("");
    if (data.session) {
      setAuthModalOpen(false);
      showToast(tr({ en: "Account created, you are now signed in!", hu: "Fiók létrehozva, sikeresen bejelentkeztél!" }));
      if (!(isCand && pendingApplyJob)) setActiveTab(authSelectedRole);
    } else {
      setAuthMode("login");
      setLoginEmail(email);
      setAuthInfo(
        tr({ en: `We sent a confirmation email to ${email}. Click the link in the email, then sign in.`, hu: `Megerősítő e-mailt küldtünk a(z) ${email} címre. Kattints a levélben található linkre, majd jelentkezz be.` })
      );
    }
  };

  // Filtered jobs for Public Job Board
  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.description.toLowerCase().includes(q) ||
        job.requirements.some((r) => r.toLowerCase().includes(q));
      const matchesLoc =
        locationFilter === "Összes" ||
        job.location.toLowerCase().includes(locationFilter.toLowerCase());
      const matchesMode = workModeFilter === "Összes" || job.workMode === workModeFilter;
      const matchesSal = minSalaryFilter === 0 || job.salaryMax >= minSalaryFilter;
      return matchesQuery && matchesLoc && matchesMode && matchesSal;
    });
  }, [jobs, searchQuery, locationFilter, workModeFilter, minSalaryFilter]);

  // Applications for current candidate
  const myApplications = useMemo(() => {
    return applications.filter((a) => a.candidateId === candidateProfile.id);
  }, [applications, candidateProfile.id]);

  // Applications for selected employer job
  const employerApplications = useMemo(() => {
    return applications.filter((a) => a.jobId === selectedEmployerJobId);
  }, [applications, selectedEmployerJobId]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (uid) {
      void supabase
        .from("notifications")
        .update({ read: true })
        .eq("recipient_id", uid)
        .eq("read", false);
    }
  };

  // 1-Click Job Application handler
  const handleApplyToJob = async (job: JobPosting, overrideRole?: UserRole) => {
    const effectiveRole = overrideRole ?? userRole;
    const effectiveProfile = candidateProfile;

    if (effectiveRole === "guest" || !uid) {
      setPendingApplyJob(job);
      setAuthSelectedRole("candidate");
      setAuthModalOpen(true);
      return;
    }
    if (effectiveRole === "employer") {
      showToast(tr({ en: "You can't apply from an employer account. Please sign in with a candidate account!", hu: "Munkáltatói fiókból nem adhatsz be jelentkezést. Jelentkezz be munkavállalói fiókkal!" }));
      return;
    }
    if (job.isClosed) {
      showToast(tr({ en: "This job posting is already closed.", hu: "Ez a hirdetés már lezárult." }));
      return;
    }

    const existing = applications.find(
      (a) => a.jobId === job.id && a.candidateId === effectiveProfile.id
    );
    if (existing) {
      setSelectedJobDetail(null);
      setActiveTab("candidate");
      showToast(tr({ en: "You have already applied for this position! You can track its status here.", hu: "Erre a pozícióra már jelentkeztél! Itt követheted a státuszát." }));
      return;
    }

    const screeningQuestions = job.screeningQuestions ?? [];
    let screeningAnswers: ScreeningAnswer[] = [];

    if (screeningQuestions.length > 0) {
      const evalResult = evaluateScreening(screeningQuestions, screeningDraftAnswers, lang);
      if (evalResult.missingQuestionIds.length > 0) {
        setSelectedJobDetail(job);
        setScreeningMissingIds(evalResult.missingQuestionIds);
        setScreeningFailed([]);
        showToast(
          tr({
            en: "Please answer all required screening questions before applying.",
            hu: "Kérjük, válaszolj az összes kötelező előszűrő kérdésre a jelentkezés előtt.",
          })
        );
        return;
      }
      if (!evalResult.allPassed) {
        setSelectedJobDetail(job);
        setScreeningMissingIds([]);
        setScreeningFailed(evalResult.failedDealbreakers);

        const failedListText = evalResult.failedDealbreakers
          .map(
            (f) =>
              `• ${f.question}\n  ${tr({ en: "Your answer:", hu: "A válaszod:" })} ${f.displayAnswer}\n  ${f.failureReason ?? ""}`
          )
          .join("\n\n");

        const firstReason =
          evalResult.failedDealbreakers[0]?.failureReason ??
          tr({
            en: "A mandatory requirement was not met.",
            hu: "Egy kötelező alapfeltétel nem teljesült.",
          });

        pushNotification(
          {
            recipientRole: "candidate",
            recipientName: effectiveProfile.name,
            recipientEmail: effectiveProfile.email,
            subject: tr({
              en: `ℹ️ Application not submitted: ${job.title} (${job.company})`,
              hu: `ℹ️ Jelentkezés nem került beadásra: ${job.title} (${job.company})`,
            }),
            message: tr({
              en: `Your application for "${job.title}" was blocked before submission because a mandatory criterion was not met: ${firstReason}`,
              hu: `A(z) „${job.title}” pozícióra a jelentkezés nem került beadásra, mert egy kötelező feltétel eltért: ${firstReason}`,
            }),
            emailBodyHtml:
              lang === "en"
                ? `Dear ${effectiveProfile.name},\n\nTo save time for both you and ${job.company}, ClearJob checked your answers against the mandatory criteria for "${job.title}" before submitting.\n\nBecause one or more mandatory criteria were not met, your application was not sent to HR:\n\n${failedListText}\n\nNote: Your account is not locked out for this position. If your circumstances allow adjusting an answer (for example, commuting or office days), you can return to the job posting, update your answer, and submit.\n\nBest regards,\nClearJob Transparent Job Platform`
                : `Kedves ${effectiveProfile.name}!\n\nHogy sem te, sem a(z) ${job.company} ne veszítsen feleslegesen időt és pénzt, a ClearJob beküldés előtt ellenőrizte a válaszaidat a(z) „${job.title}” pozíció kötelező feltételeivel:\n\nMivel az alábbi kötelező feltétel(ek) eltérnek, a jelentkezésed most nem került továbbításra a HR felé:\n\n${failedListText}\n\nFontos: A pozíció nincs zárolva előtted. Ha a körülményeid engedik a válasz módosítását (például mégis vállalni tudod a kért irodai napokat), térj vissza a hirdetéshez, módosítsd a választ és próbáld újra.\n\nÜdvözlettel,\nClearJob Transzparens Állásportál`,
            type: "screening_rejected",
          },
          [uid]
        );

        showToast(
          tr({
            en: `Application blocked: ${firstReason}`,
            hu: `Jelentkezés blokkolva: ${firstReason}`,
          })
        );
        return;
      }
      screeningAnswers = evalResult.answers;
    }

    const tempId = `temp-${Date.now()}`;
    const newApp: ApplicationItem = {
      id: tempId,
      jobId: job.id,
      candidateId: effectiveProfile.id,
      candidateName: effectiveProfile.name,
      candidateRole: effectiveProfile.title,
      candidateEmail: effectiveProfile.email,
      candidatePhone: effectiveProfile.phone,
      candidateLocation: effectiveProfile.location,
      candidateExperienceYears: effectiveProfile.experienceYears,
      candidateSkills: [...effectiveProfile.skills],
      candidateBio: effectiveProfile.bio,
      status: "received",
      appliedAt: tr({ en: "Today", hu: "Ma" }),
      updatedAt: tr({ en: "Just now", hu: "Épp most" }),
      aiMatchScore: 0,
      aiStrengths: [],
      aiMissingSkills: [],
      aiExperienceFit: "",
      screeningAnswers,
      timeline: [
        {
          date: new Date().toLocaleString(dateLocale),
          title: tr({ en: "Received", hu: "Beérkezett" }),
          detail:
            screeningAnswers.length > 0
              ? tr({
                  en: `Application sent with CV ${effectiveProfile.cvFileName} and ${screeningAnswers.length} verified screening answer(s).`,
                  hu: `Jelentkezés elküldve a(z) ${effectiveProfile.cvFileName} önéletrajzzal és ${screeningAnswers.length} megválaszolt előszűrő kérdéssel.`,
                })
              : tr({
                  en: `Application sent with CV ${effectiveProfile.cvFileName}.`,
                  hu: `Jelentkezés elküldve a(z) ${effectiveProfile.cvFileName} önéletrajzzal.`,
                }),
          actor: "Munkavállaló",
        },
      ],
    };

    setApplications((prev) => [newApp, ...prev]);
    setSelectedJobDetail(null);
    setScreeningDraftAnswers({});
    setScreeningMissingIds([]);
    setScreeningFailed([]);
    setActiveTab("candidate");

    const baseInsert = {
      job_id: job.id,
      candidate_id: uid,
      status: "received",
      ai_match_score: 0,
      ai_strengths: [],
      ai_missing_skills: [],
      ai_experience_fit: "",
      timeline: newApp.timeline,
    };

    let { data, error } = await supabase
      .from("applications")
      .insert({ ...baseInsert, screening_answers: screeningAnswers })
      .select(APP_SELECT)
      .single();

    if (error && /general_motivation|work_likes|work_dislikes|personality_profile/i.test(error.message)) {
      const legacySelect =
        "*, candidate:profiles!applications_candidate_id_fkey(name, title, email, phone, location, experience_years, skills, bio, cv_path)";
      const retry = await supabase
        .from("applications")
        .insert({ ...baseInsert, screening_answers: screeningAnswers })
        .select(legacySelect)
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error && error.message.toLowerCase().includes("screening_answers")) {
      const retry = await supabase
        .from("applications")
        .insert(baseInsert)
        .select(APP_SELECT)
        .single();
      data = retry.data;
      error = retry.error;
      if (!error) {
        showToast(
          tr({
            en: "Application saved, but run supabase/migration_screening.sql to persist screening answers.",
            hu: "Jelentkezés mentve, de futtasd a supabase/migration_screening.sql fájlt az előszűrő válaszok tárolásához!",
          })
        );
      }
    }

    if (error || !data) {
      setApplications((prev) => prev.filter((a) => a.id !== tempId));
      showToast(
        error?.code === "23505"
          ? tr({ en: "You have already applied for this position!", hu: "Erre a pozícióra már jelentkeztél!" })
          : tr({ en: `Application failed: ${error?.message ?? "unknown error"}`, hu: `A jelentkezés nem sikerült: ${error?.message ?? "ismeretlen hiba"}` })
      );
      return;
    }
    const saved = rowToApp(data);
    setApplications((prev) => prev.map((a) => (a.id === tempId ? saved : a)));

    const answersSummary =
      screeningAnswers.length > 0
        ? "\n\n" +
          tr({ en: "Screening answers:", hu: "Előszűrő válaszok:" }) +
          "\n" +
          screeningAnswers.map((a) => `• ${a.question}: ${a.displayAnswer}`).join("\n")
        : "";

    pushNotification(
      {
        recipientRole: "candidate",
        recipientName: effectiveProfile.name,
        recipientEmail: effectiveProfile.email,
        subject: tr({ en: `Application confirmed: ${job.title} (${job.company})`, hu: `Jelentkezés visszaigazolva: ${job.title} (${job.company})` }),
        message:
          screeningAnswers.length > 0
            ? tr({
                en: `Your application for "${job.title}" has been received (all mandatory criteria met).`,
                hu: `Pályázatod beérkezett a(z) „${job.title}” pozícióra (minden kötelező feltétel teljesült).`,
              })
            : tr({
                en: `Your application for "${job.title}" has been received.`,
                hu: `Pályázatod beérkezett a(z) „${job.title}” pozícióra.`,
              }),
        emailBodyHtml:
          lang === "en"
            ? `Dear ${effectiveProfile.name},\n\nClearJob has recorded your application for the following position:\n• Position: ${job.title}\n• Employer: ${job.company}\n• Attached CV: ${effectiveProfile.cvFileName}\n• Guaranteed feedback deadline: ${job.feedbackGuaranteeDays} business days${answersSummary}\n\nOn your dashboard you can see in real time when HR opens or moves your application forward.\n\nBest regards,\nClearJob Transparent Job Platform`
            : `Kedves ${effectiveProfile.name}!\n\nA ClearJob rendszer rögzítette a jelentkezésedet a következő pozícióra:\n• Pozíció: ${job.title}\n• Munkáltató: ${job.company}\n• Csatolt CV: ${effectiveProfile.cvFileName}\n• Garantált visszajelzési határidő: ${job.feedbackGuaranteeDays} munkanap${answersSummary}\n\nA vezérlőpultodon valós időben látod, amint a HR megnyitja vagy továbbmozgatja a pályázatodat.\n\nÜdvözlettel,\nClearJob Transzparens Állásportál`,
        type: "new_application",
      },
      [uid]
    );
    pushNotification(
      {
        recipientRole: "employer",
        recipientName: `${job.company} HR`,
        recipientEmail: "",
        subject: tr({ en: `New applicant: ${effectiveProfile.name} – ${job.title}`, hu: `Új jelentkező: ${effectiveProfile.name} – ${job.title}` }),
        message:
          screeningAnswers.length > 0
            ? tr({
                en: `${effectiveProfile.name} applied for "${job.title}" and met all mandatory screening criteria.`,
                hu: `${effectiveProfile.name} jelentkezett a(z) „${job.title}” pozícióra, és minden kötelező előszűrő feltételnek megfelelt.`,
              })
            : tr({
                en: `${effectiveProfile.name} applied for "${job.title}".`,
                hu: `${effectiveProfile.name} jelentkezett a(z) „${job.title}” pozícióra.`,
              }),
        emailBodyHtml:
          lang === "en"
            ? `Dear HR Team,\n\nA new pre-qualified application has arrived on ClearJob:\n• Position: ${job.title}\n• Candidate: ${effectiveProfile.name}${effectiveProfile.title ? ` (${effectiveProfile.title})` : ""}\n• Experience: ${effectiveProfile.experienceYears} years${answersSummary}\n\nPlease respond to the candidate on the Employer dashboard within the committed ${job.feedbackGuaranteeDays} business days.\n\nBest regards,\nClearJob`
            : `Kedves HR Csapat!\n\nÚj előszűrt jelentkezés érkezett a ClearJobon:\n• Pozíció: ${job.title}\n• Jelölt: ${effectiveProfile.name}${effectiveProfile.title ? ` (${effectiveProfile.title})` : ""}\n• Tapasztalat: ${effectiveProfile.experienceYears} év${answersSummary}\n\nKérjük, a vállalt ${job.feedbackGuaranteeDays} munkanapon belül jelezzen vissza a jelöltnek a Munkáltatói vezérlőpulton.\n\nÜdvözlettel,\nClearJob`,
        type: "new_application",
      },
      [job.employerId]
    );

    showToast(tr({ en: `Application submitted: ${job.title}!`, hu: `Sikeres jelentkezés: ${job.title}!` }));
  };

  // Candidate books an interview slot
  const handleSelectInterviewSlot = (appId: string, slot: string) => {
    const targetApp = applications.find((a) => a.id === appId);
    if (!targetApp) return;
    const job = jobs.find((j) => j.id === targetApp.jobId);

    const patch: Partial<ApplicationItem> = {
      selectedInterviewSlot: slot,
      timeline: [
        ...targetApp.timeline,
        {
          date: new Date().toLocaleString(dateLocale),
          title: tr({ en: "Interview slot confirmed", hu: "Interjúidőpont véglegesítve" }),
          detail: tr({ en: `Selected slot: ${slot}`, hu: `Kiválasztott időpont: ${slot}` }),
          actor: "Munkavállaló",
        },
      ],
    };
    applyLocalAppPatch(appId, patch);
    void persistApp(appId, patch);

    pushNotification(
      {
        recipientRole: "employer",
        recipientName: `${job?.company ?? tr({ en: "Employer", hu: "Munkáltató" })} HR`,
        recipientEmail: "",
        subject: tr({ en: `Interview slot booked: ${targetApp.candidateName} (${slot})`, hu: `Interjúidőpont lefoglalva: ${targetApp.candidateName} (${slot})` }),
        message: tr({ en: `${targetApp.candidateName} booked the following interview slot for "${job?.title}": ${slot}.`, hu: `${targetApp.candidateName} lefoglalta a következő interjúidőpontot a(z) „${job?.title}” pozícióhoz: ${slot}.` }),
        emailBodyHtml: lang === "en" ? `Dear HR Team,\n\n${targetApp.candidateName} has confirmed and booked an interview slot in the ClearJob calendar:\n\n• Position: ${job?.title}\n• Time: ${slot}\n• Candidate contact: ${targetApp.candidateEmail} | ${targetApp.candidatePhone}\n\nPlease be punctual! Under ClearJob's mutual accountability policy, a missed interview lowers the company's public reliability score.` : `Kedves HR Csapat!\n\n${targetApp.candidateName} visszaigazolta és lefoglalta az interjúidőpontot a ClearJob naptárban:\n\n• Pozíció: ${job?.title}\n• Időpont: ${slot}\n• Jelölt elérhetősége: ${targetApp.candidateEmail} | ${targetApp.candidatePhone}\n\nKérjük a pontos megjelenést! A ClearJob kölcsönös elszámoltathatósági szabályzata szerint az elmaradt interjú a cég nyilvános megbízhatósági mutatóját csökkenti.`,
        type: "interview",
      },
      [job?.employerId]
    );

    showToast(tr({ en: `Interview slot booked: ${slot}`, hu: `Interjúidőpont sikeresen lefoglalva: ${slot}` }));
  };

  // Candidate reports Employer No-Show / No Feedback
  const handleCandidateReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportModalApp) return;
    const job = jobs.find((j) => j.id === reportModalApp.jobId);

    const reasonLabel =
      reportReasonType === "no_show"
        ? tr({ en: "Candidate report: The employer did not show up for the scheduled interview.", hu: "Munkavállalói jelentés: A munkáltató nem jelent meg a leegyeztetett interjún." })
        : tr({ en: "Candidate report: The employer did not respond by the committed deadline.", hu: "Munkavállalói jelentés: A munkáltató nem jelzett vissza a vállalt határidőig." });

    const fullReason = reportCustomNote.trim()
      ? tr({ en: `${reasonLabel} Note: "${reportCustomNote.trim()}"`, hu: `${reasonLabel} Megjegyzés: „${reportCustomNote.trim()}”` })
      : reasonLabel;

    const patch: Partial<ApplicationItem> = {
      status: "no_show",
      noShowReportedBy: "candidate",
      noShowReason: fullReason,
      timeline: [
        ...reportModalApp.timeline,
        {
          date: new Date().toLocaleString(dateLocale),
          title: tr({ en: "Interview missed / Closed with note", hu: "Interjú elmaradt / Megjegyzéssel lezárva" }),
          detail: tr({ en: `${fullReason} (The employer's reliability score was automatically lowered.)`, hu: `${fullReason} (A munkáltató megbízhatósági mutatója automatikusan csökkentve.)` }),
          actor: "Munkavállaló",
        },
      ],
    };
    applyLocalAppPatch(reportModalApp.id, patch);
    void persistApp(reportModalApp.id, patch);

    if (job?.employerId) {
      setJobs((prev) =>
        prev.map((j) =>
          j.employerId === job.employerId
            ? {
                ...j,
                reliabilityRate: Math.max(50, j.reliabilityRate - 12),
                reliabilityIncidents: j.reliabilityIncidents + 1,
              }
            : j
        )
      );
      void supabase
        .rpc("report_employer_incident", { p_application_id: reportModalApp.id })
        .then(({ error }) => {
          if (error) console.error("Megbízhatósági ráta frissítése sikertelen:", error);
        });
    }

    pushNotification(
      {
        recipientRole: "employer",
        recipientName: `${job?.company ?? tr({ en: "Employer", hu: "Munkáltató" })} ${tr({ en: "Management & HR", hu: "Vezetőség & HR" })}`,
        recipientEmail: "",
        subject: tr({ en: `Transparency report: Missed interview / feedback (${job?.company})`, hu: `Transzparencia Bejelentés: Elmaradt interjú / visszajelzés (${job?.company})` }),
        message: tr({ en: `${reportModalApp.candidateName} reported: "${fullReason}". ${job?.company}'s public reliability rate dropped by 12%.`, hu: `${reportModalApp.candidateName} jelezte: „${fullReason}”. A(z) ${job?.company} nyilvános megbízhatósági rátája 12%-kal csökkent.` }),
        emailBodyHtml: lang === "en" ? `ClearJob Transparency Notice\n\nReporting candidate: ${reportModalApp.candidateName}\nAffected posting: ${job?.title} (${job?.company})\nReason: ${fullReason}\n\nUnder ClearJob's mutual accountability principle, the incident has been recorded in the application history and the company's public reliability rate on the job board was updated automatically.` : `ClearJob Transzparencia Értesítés\n\nBejelentő munkavállaló: ${reportModalApp.candidateName}\nÉrintett hirdetés: ${job?.title} (${job?.company})\nBejelentés oka: ${fullReason}\n\nA ClearJob kölcsönös elszámoltathatósági elve alapján az eset rögzítésre került a jelentkezés történetében, és a vállalat nyilvános Megbízhatósági rátája az állásbörzén automatikusan frissült.`,
        type: "no_show",
      },
      [job?.employerId]
    );

    setReportModalApp(null);
    setReportCustomNote("");
    showToast(
      tr({ en: "Report recorded! The company's reliability score was updated and a notification was sent.", hu: "Bejelentés rögzítve! A cég megbízhatósági mutatója frissült és értesítést küldtünk." })
    );
  };

  // HR changes candidate status (via Kanban drag-drop or button click)
  const handleEmployerStatusChange = (
    app: ApplicationItem,
    newStatus: ApplicationStatus,
    mandatoryReason?: string
  ) => {
    if (newStatus === "rejected" && !mandatoryReason) {
      setRejectModalApp(app);
      setRejectionReasonText(
        tr({ en: "Thank you for your application and the time you invested! During the professional review we decided to move forward with a candidate who has several years of direct industry experience in the advertised technology environment.", hu: "Köszönjük a jelentkezésedet és a befektetett időt! A szakmai elbírálás során most olyan jelölttel léptünk tovább, akinek több éves közvetlen iparági tapasztalata van a meghirdetett technológiai környezetben." })
      );
      return;
    }
    if (newStatus === app.status) return;

    const job = jobs.find((j) => j.id === app.jobId);
    const statusMeta = STATUS_CONFIG_L[newStatus];

    const patch: Partial<ApplicationItem> = {
      status: newStatus,
      ...(newStatus === "rejected" ? { hrRejectionReason: mandatoryReason } : {}),
      timeline: [
        ...app.timeline,
        {
          date: new Date().toLocaleString(dateLocale),
          title: statusMeta.label,
          detail:
            newStatus === "rejected" && mandatoryReason
              ? tr({ en: `HR justification: "${mandatoryReason}"`, hu: `HR indoklás: „${mandatoryReason}”` })
              : tr({ en: `HR changed the application status: ${statusMeta.label}.`, hu: `A HR módosította a pályázat státuszát: ${statusMeta.label}.` }),
          actor: "HR",
        },
      ],
    };
    applyLocalAppPatch(app.id, patch);
    void persistApp(app.id, patch);

    pushNotification(
      {
        recipientRole: "candidate",
        recipientName: app.candidateName,
        recipientEmail: app.candidateEmail,
        subject: tr({ en: `Status change: ${job?.title} → ${statusMeta.label}`, hu: `Státuszváltozás: ${job?.title} → ${statusMeta.label}` }),
        message: tr({ en: `New status of your application for "${job?.title}": ${statusMeta.label}.`, hu: `Pályázatod új státusza a(z) „${job?.title}” pozíciónál: ${statusMeta.label}.` }),
        emailBodyHtml: lang === "en" ? `Dear ${app.candidateName},\n\nThe ${job?.company} HR team has updated the status of your application for "${job?.title}":\n\n• New status: ${statusMeta.label}\n• Description: ${statusMeta.description}${
          newStatus === "rejected" && mandatoryReason
            ? `\n\n• Professional HR feedback for you:\n"${mandatoryReason}"`
            : ""
        }${
          newStatus === "confirmed"
            ? `\n\n• Next step: Sign in to the Candidate dashboard and pick an interview slot that suits you from the built-in calendar!`
            : ""
        }\n\nBest regards,\nClearJob Transparent Recruiting System` : `Kedves ${app.candidateName}!\n\nA(z) ${job?.company} HR csapata frissítette a(z) „${job?.title}” pozícióra beadott jelentkezésed státuszát:\n\n• Új státusz: ${statusMeta.label}\n• Leírás: ${statusMeta.description}${
          newStatus === "rejected" && mandatoryReason
            ? `\n\n• Szakmai HR visszajelzés a számodra:\n„${mandatoryReason}”`
            : ""
        }${
          newStatus === "confirmed"
            ? `\n\n• Következő lépés: Lépj be a Munkavállalói vezérlőpultra, és válaszd ki a számodra megfelelő interjúidőpontot a beépített naptárból!`
            : ""
        }\n\nÜdvözlettel,\nClearJob Transzparens Toborzási Rendszer`,
        type: newStatus === "confirmed" ? "interview" : "status_change",
      },
      [app.candidateId]
    );

    showToast(tr({ en: `${app.candidateName}'s status updated: ${statusMeta.shortLabel}`, hu: `${app.candidateName} státusza frissült: ${statusMeta.shortLabel}` }));
  };

  // HR marks Candidate as No-Show
  const handleEmployerMarkCandidateNoShow = (app: ApplicationItem) => {
    const job = jobs.find((j) => j.id === app.jobId);
    const warningText = tr({ en: `Did not respond and did not show up for the interview (${
      job?.company ?? "HR"
    } – ${new Date().toLocaleDateString(dateLocale)})`, hu: `Nem jelzett vissza és nem jelent meg az interjún (${
      job?.company ?? "HR"
    } – ${new Date().toLocaleDateString(dateLocale)})` });

    const patch: Partial<ApplicationItem> = {
      status: "no_show",
      noShowReportedBy: "employer",
      noShowReason:
        tr({ en: "HR record: The applicant did not show up for the booked interview without prior notice.", hu: "HR jegyzőkönyv: A pályázó előzetes jelzés nélkül nem jelent meg a lefoglalt interjún." }),
      candidateInternalWarning: warningText,
      timeline: [
        ...app.timeline,
        {
          date: new Date().toLocaleString(dateLocale),
          title: tr({ en: "Interview missed / Closed with note", hu: "Interjú elmaradt / Megjegyzéssel lezárva" }),
          detail: tr({ en: "HR recorded: the applicant did not show up for the interview without prior notice.", hu: "A HR rögzítette: a pályázó előzetes jelzés nélkül nem jelent meg az interjún." }),
          actor: "HR",
        },
      ],
    };
    applyLocalAppPatch(app.id, patch);
    void persistApp(app.id, patch);

    pushNotification(
      {
        recipientRole: "candidate",
        recipientName: app.candidateName,
        recipientEmail: app.candidateEmail,
        subject: tr({ en: `Recorded absence: Missed interview (${job?.title})`, hu: `Rögzített hiányzás: Elmaradt interjú (${job?.title})` }),
        message: tr({ en: `${job?.company} HR recorded that you did not show up for the interview without prior notice.`, hu: `A(z) ${job?.company} HR rögzítette, hogy előzetes jelzés nélkül nem jelentél meg az interjún.` }),
        emailBodyHtml: lang === "en" ? `Dear ${app.candidateName},\n\nThe ${job?.company} HR team reported that you did not attend the booked interview slot without cancelling in advance.\n\nUnder ClearJob's mutual accountability policy, your application received the "Interview missed / Closed with note" status, and an internal warning was added to your profile: "Did not respond and did not show up for the interview".` : `Kedves ${app.candidateName}!\n\nA(z) ${job?.company} HR csapata jelezte, hogy a lefoglalt interjúidőpontban előzetes lemondás nélkül nem jelentél meg.\n\nA ClearJob kölcsönös elszámoltathatósági szabályzata alapján a pályázatod „Interjú elmaradt / Megjegyzéssel lezárva” státuszt kapott, és a profilodhoz belső figyelmeztető megjegyzés került: „Nem jelzett vissza és nem jelent meg az interjún”.`,
        type: "no_show",
      },
      [app.candidateId]
    );

    showToast(tr({ en: `HR "No-show" flag recorded on ${app.candidateName}'s profile.`, hu: `HR „Nem jelent meg” jelzés rögzítve ${app.candidateName} profilján.` }));
  };

  // Bulk Action: "Pozíció betöltve"
  const handleBulkPositionFilled = () => {
    const job = jobs.find((j) => j.id === selectedEmployerJobId);
    if (!job) return;

    const pendingStatuses: ApplicationStatus[] = [
      "received",
      "ai_screening",
      "in_review",
      "confirmed",
    ];
    const affectedApps = applications.filter(
      (a) => a.jobId === selectedEmployerJobId && pendingStatuses.includes(a.status)
    );

    setJobs((prev) =>
      prev.map((j) => (j.id === selectedEmployerJobId ? { ...j, isClosed: true } : j))
    );
    void supabase
      .from("jobs")
      .update({ is_closed: true })
      .eq("id", job.id)
      .then(({ error }) => {
        if (error) showToast(tr({ en: `Failed to close posting: ${error.message}`, hu: `Hirdetés lezárása sikertelen: ${error.message}` }));
      });

    affectedApps.forEach((a) => {
      const patch: Partial<ApplicationItem> = {
        status: "position_filled",
        timeline: [
          ...a.timeline,
          {
            date: new Date().toLocaleString(dateLocale),
            title: tr({ en: "Position filled / Closed", hu: "Pozíció betöltve / Lezárult" }),
            detail:
              tr({ en: "The employer filled the position, so every pending applicant was notified immediately.", hu: "A munkáltató betöltötte a pozíciót, így minden függőben lévő jelentkező azonnali értesítést kapott." }),
            actor: "HR",
          },
        ],
      };
      applyLocalAppPatch(a.id, patch);
      void persistApp(a.id, patch);
    });

    affectedApps.forEach((a) =>
      pushNotification(
        {
          recipientRole: "candidate",
          recipientName: a.candidateName,
          recipientEmail: a.candidateEmail,
          subject: tr({ en: `ℹ️ Position filled / Closed: ${job.title} (${job.company})`, hu: `ℹ️ Pozíció betöltve / Lezárult: ${job.title} (${job.company})` }),
          message: tr({ en: `The "${job.title}" position has been filled and the selection process is closed.`, hu: `A(z) „${job.title}” pozíció betöltésre került, a kiválasztási folyamat lezárult.` }),
          emailBodyHtml: lang === "en" ? `Dear ${a.candidateName},\n\nThank you for applying for the "${job.title}" position at ${job.company}!\n\nIn line with ClearJob's instant feedback guarantee, we would like to inform you that the position has been filled with another candidate, so the selection process is now closed.\n\nThank you for your time, and we wish you every success in your search!\n\nBest regards,\n${job.company} HR Team & ClearJob` : `Kedves ${a.candidateName}!\n\nKöszönjük, hogy pályáztál a(z) ${job.company} „${job.title}” pozíciójára!\n\nA ClearJob azonnali visszajelzési garanciájának megfelelően tájékoztatunk, hogy a pozíciót egy másik jelölttel betöltöttük, így a kiválasztási folyamat lezárult.\n\nKöszönjük a befektetett idődet, és sok sikert kívánunk a további kereséshez!\n\nÜdvözlettel,\n${job.company} HR Csapat & ClearJob`,
          type: "position_filled",
        },
        [a.candidateId]
      )
    );

    showToast(
      tr({ en: `"${job.title}" closed! ${affectedApps.length} pending applicant(s) updated to "Position filled".`, hu: `„${job.title}” lezárva! ${affectedApps.length} függőben lévő jelentkező státusza „Pozíció betöltve” állapotra frissült.` })
    );
  };

  // Close / reopen a job
  const handleToggleJobClosed = async (job: JobPosting) => {
    const next = !job.isClosed;
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, isClosed: next } : j)));
    const { error } = await supabase.from("jobs").update({ is_closed: next }).eq("id", job.id);
    if (error) {
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, isClosed: !next } : j)));
      showToast(tr({ en: `Save error: ${error.message}`, hu: `Mentési hiba: ${error.message}` }));
      return;
    }
    showToast(next ? tr({ en: `Posting closed: ${job.title}`, hu: `Hirdetés lezárva: ${job.title}` }) : tr({ en: `Posting reopened: ${job.title}`, hu: `Hirdetés újranyitva: ${job.title}` }));
  };

  // Delete a job
  const handleDeleteJob = async (job: JobPosting) => {
    if (!window.confirm(tr({ en: `Are you sure you want to delete "${job.title}"? Its applications will be deleted too.`, hu: `Biztosan törlöd a(z) „${job.title}” hirdetést? A jelentkezések is törlődnek.` })))
      return;
    const prevJobs = jobs;
    setJobs((prev) => prev.filter((j) => j.id !== job.id));
    setApplications((prev) => prev.filter((a) => a.jobId !== job.id));
    const { error } = await supabase.from("jobs").delete().eq("id", job.id);
    if (error) {
      setJobs(prevJobs);
      showToast(tr({ en: `Delete failed: ${error.message}`, hu: `Törlés sikertelen: ${error.message}` }));
      return;
    }
    showToast(tr({ en: `Posting deleted: ${job.title}`, hu: `Hirdetés törölve: ${job.title}` }));
  };

  // CV upload (profile)
  const handleCvUpload = async (file: File) => {
    if (!uid) return;
    showToast(tr({ en: "Uploading CV...", hu: "Önéletrajz feltöltése folyamatban..." }));
    const path = await uploadCv(uid, file);
    if (!path) {
      showToast(tr({ en: "CV upload failed.", hu: "Az önéletrajz feltöltése nem sikerült." }));
      return;
    }
    skipProfileSaveRef.current = true;
    setCandidateProfile((prev) => ({ ...prev, cvFileName: cvNameFromPath(path) }));
    showToast(tr({ en: `New CV uploaded: ${file.name}`, hu: `Új önéletrajz feltöltve: ${file.name}` }));
  };

  // Create or Edit Job Posting
  const handleSaveJobPosting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || userRole !== "employer") {
      showToast(tr({ en: "Please sign in with an employer account to post a job!", hu: "Hirdetés feladásához jelentkezz be munkáltatói fiókkal!" }));
      return;
    }
    const reqArray = jobForm.requirementsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const benefitsArray = jobForm.benefitsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const rawMin = Number(jobForm.salaryMinText.replace(/\s+/g, ""));
    const rawMax = Number(jobForm.salaryMaxText.replace(/\s+/g, ""));
    const hasMin = Number.isFinite(rawMin) && rawMin > 0;
    const hasMax = Number.isFinite(rawMax) && rawMax > 0;
    const hasSalary = hasMin || hasMax;
    const fmtSal = (n: number) => n.toLocaleString(lang === "hu" ? "hu-HU" : "en-US");
    const unitLabel = jobForm.salaryCurrency === "EUR" ? " EUR" : " Ft";
    const grossPrefix = lang === "hu" ? "Bruttó " : "Gross ";
    const perMo = lang === "hu" ? " / hó" : " / mo";
    const salaryRange = !hasSalary
      ? ""
      : hasMin && hasMax
        ? `${grossPrefix}${fmtSal(rawMin)} – ${fmtSal(rawMax)}${unitLabel}${perMo}`
        : hasMin
          ? `${grossPrefix}${fmtSal(rawMin)}${unitLabel}+${perMo}`
          : `${grossPrefix}${lang === "hu" ? "max. " : "up to "}${fmtSal(rawMax)}${unitLabel}${perMo}`;
    const salaryMin = hasMin ? rawMin : hasMax ? rawMax : 0;
    const salaryMax = hasMax ? rawMax : hasMin ? rawMin : 0;

    const combinedQuestions: ScreeningQuestion[] = [
      ...basicCriteriaToQuestions(jobForm.basicCriteria, {
        workMode: jobForm.workMode,
        hasSalary,
        salaryLabel: salaryRange,
        lang,
      }),
      ...jobForm.customQuestions.filter((q) => q.question.trim().length > 0).slice(0, 3),
    ];

    if (editingJob) {
      const patch: Partial<JobPosting> = {
        title: jobForm.title,
        company: jobForm.company,
        location: jobForm.location,
        workMode: jobForm.workMode,
        salaryRange,
        salaryMin,
        salaryMax,
        description: jobForm.description,
        requirements: reqArray,
        benefits: benefitsArray,
        packageTier: jobForm.packageTier,
        screeningQuestions: combinedQuestions,
      };
      const before = editingJob;
      setJobs((prev) => prev.map((j) => (j.id === before.id ? { ...j, ...patch } : j)));
      setJobModalOpen(false);
      setEditingJob(null);
      let { error } = await supabase.from("jobs").update(jobToRow(patch)).eq("id", before.id);
      if (error && error.message.toLowerCase().includes("screening_questions")) {
        const { screeningQuestions: _drop, ...fallbackPatch } = patch;
        const retry = await supabase.from("jobs").update(jobToRow(fallbackPatch)).eq("id", before.id);
        error = retry.error;
        if (!error) {
          showToast(
            tr({
              en: "Posting updated, but run supabase/migration_screening.sql to save screening questions in DB.",
              hu: "Hirdetés frissítve, de futtasd a supabase/migration_screening.sql fájlt az előszűrő kérdések mentéséhez!",
            })
          );
          return;
        }
      }
      if (error) {
        setJobs((prev) => prev.map((j) => (j.id === before.id ? before : j)));
        showToast(tr({ en: `Save error: ${error.message}`, hu: `Mentési hiba: ${error.message}` }));
        return;
      }
      showToast(tr({ en: `Posting updated: ${jobForm.title}`, hu: `Hirdetés frissítve: ${jobForm.title}` }));
    } else {
      const company = jobForm.company || employerAccount.company;
      const newJob: Partial<JobPosting> = {
        title: jobForm.title || tr({ en: "New position", hu: "Új pozíció" }),
        company,
        companyLogoText: company.slice(0, 2).toUpperCase(),
        location: jobForm.location,
        workMode: jobForm.workMode,
        salaryRange,
        salaryMin,
        salaryMax,
        feedbackGuaranteeDays: employerAccount.feedbackGuaranteeDays || 3,
        isClosed: false,
        description:
          jobForm.description ||
          tr({ en: "We are looking for a new team member with a transparent selection process and guaranteed feedback.", hu: "Transzparens kiválasztási folyamattal és garantált visszajelzéssel keresünk új csapattagot." }),
        requirements: reqArray,
        benefits: benefitsArray,
        availableSlots: [3, 5, 7].map((d) => {
          const dt = new Date();
          dt.setDate(dt.getDate() + d);
          return `${dt.toLocaleDateString(dateLocale, { year: "numeric", month: "short", day: "numeric", weekday: "long" })} 10:00 – 10:45`;
        }),
        packageTier: jobForm.packageTier,
        screeningQuestions: combinedQuestions,
      };
      let { data, error } = await supabase
        .from("jobs")
        .insert({ ...jobToRow(newJob), employer_id: uid })
        .select(JOB_SELECT)
        .single();
      if (error && error.message.toLowerCase().includes("screening_questions")) {
        const { screeningQuestions: _drop, ...fallbackJob } = newJob;
        const retry = await supabase
          .from("jobs")
          .insert({ ...jobToRow(fallbackJob), employer_id: uid })
          .select(JOB_SELECT)
          .single();
        data = retry.data;
        error = retry.error;
        if (!error && data) {
          showToast(
            tr({
              en: "Posting saved, but run supabase/migration_screening.sql to persist screening questions.",
              hu: "Hirdetés mentve, de futtasd a supabase/migration_screening.sql fájlt az előszűrő kérdések mentéséhez!",
            })
          );
        }
      }
      if (error || !data) {
        showToast(tr({ en: `Failed to save the posting: ${error?.message ?? "unknown error"}`, hu: `A hirdetés mentése nem sikerült: ${error?.message ?? "ismeretlen hiba"}` }));
        return;
      }
      const saved = rowToJob(data);
      if ((!saved.screeningQuestions || saved.screeningQuestions.length === 0) && combinedQuestions.length > 0) {
        saved.screeningQuestions = combinedQuestions;
      }
      setJobs((prev) => [saved, ...prev]);
      setSelectedEmployerJobId(saved.id);
      setJobModalOpen(false);
      setEditingJob(null);

      const qCount = combinedQuestions.length;
      pushNotification(
        {
          recipientRole: "employer",
          recipientName: employerAccount.name || employerAccount.company,
          recipientEmail: employerAccount.email,
          subject: tr({
            en: `Job posting published: ${saved.title}`,
            hu: `Álláshirdetés közzétéve: ${saved.title}`,
          }),
          message: tr({
            en: `Your posting "${saved.title}" is now live with ${qCount} concrete screening question(s).`,
            hu: `A(z) „${saved.title}” hirdetésed aktív (${qCount} konkrét előszűrő kérdéssel).`,
          }),
          emailBodyHtml:
            lang === "en"
              ? `Dear ${employerAccount.name || "Partner"},\n\nYour job posting "${saved.title}" (${saved.company}) is now live on ClearJob!\n\n• Package: ${saved.packageTier ?? jobForm.packageTier}\n• Concrete screening questions active: ${qCount}\n• Committed feedback SLA: ${saved.feedbackGuaranteeDays} business days\n\nCandidates who do not meet your mandatory criteria will receive an instant transparent message and won't clutter your inbox.\n\nBest regards,\nClearJob`
              : `Kedves ${employerAccount.name || "Partnerünk"}!\n\nA(z) „${saved.title}” (${saved.company}) álláshirdetésed sikeresen megjelent a ClearJobon!\n\n• Csomag: ${saved.packageTier ?? jobForm.packageTier}\n• Aktív konkrét előszűrő kérdések száma: ${qCount}\n• Vállalt visszajelzési határidő: ${saved.feedbackGuaranteeDays} munkanap\n\nAzok a jelentkezők, akik nem felelnek meg a kötelező feltételeknek, azonnali, kulturált tájékoztatást kapnak, és be sem kerülnek a beérkezők közé.\n\nÜdvözlettel,\nClearJob`,
          type: "status_change",
        },
        [uid]
      );

      showToast(tr({ en: `Posting published (${jobForm.packageTier})!`, hu: `Hirdetés közzétéve (${jobForm.packageTier})!` }));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF9] text-[#24332C]">
      {/* Toast Notification Banner */}
      {toastBanner && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md rounded-2xl bg-[#559477] px-5 py-3.5 text-sm font-medium text-white shadow-xl border border-[#467F65] flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-[#E3EFE6] shrink-0" />
          <span>{toastBanner}</span>
        </div>
      )}

      {/* ── TOP HEADER ── */}
      <header className="sticky top-0 z-40 bg-[#FAFBF9]/95 backdrop-blur-md text-[#24332C] border-b border-[#E3EFE6]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            {/* Brand Logo */}
            <button
              type="button"
              onClick={() => setActiveTab("jobs")}
              className="flex items-center gap-3 text-left group cursor-pointer"
            >
              <ClearJobLogo size="md" />
              <div className="hidden xl:block">
                <span className="rounded-full bg-[#E3EFE6] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#24332C]">
                  {tr({ en: "100% Transparent ATS", hu: "100% Transzparens ATS" })}
                </span>
                <p className="text-[11px] text-[#5C6F65] mt-0.5">
                  {tr({ en: "Mutual accountability · Real-time CV tracking · Concrete screening", hu: "Kölcsönös elszámoltathatóság · Valós idejű CV-követés · Konkrét előszűrés" })}
                </p>
              </div>
            </button>

            {/* Primary Navigation */}
            <nav className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F2F5F0] p-1 border border-[#DCE6DD]/70">
              <button
                type="button"
                onClick={() => setActiveTab("jobs")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  activeTab === "jobs"
                    ? "bg-[#559477] text-white shadow-xs"
                    : "text-[#24332C]/80 hover:bg-[#E3EFE6]/70"
                }`}
              >
                <Briefcase className="h-4 w-4" />
                <span>{tr({ en: "Job board", hu: "Állásbörze" })} ({jobs.filter((j) => !j.isClosed).length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (userRole === "guest") {
                    setAuthSelectedRole("candidate");
                    setAuthMode("login");
                    setAuthModalOpen(true);
                    return;
                  }
                  setActiveTab("candidate");
                }}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  activeTab === "candidate"
                    ? "bg-[#559477] text-white shadow-xs"
                    : "text-[#24332C]/80 hover:bg-[#E3EFE6]/70"
                }`}
              >
                <User className="h-4 w-4" />
                <span>{tr({ en: "Candidate dashboard", hu: "Munkavállalói Pult" })} ({myApplications.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (userRole === "guest") {
                    setAuthSelectedRole("employer");
                    setAuthMode("login");
                    setAuthModalOpen(true);
                    return;
                  }
                  setActiveTab("employer");
                }}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  activeTab === "employer"
                    ? "bg-[#559477] text-white shadow-xs"
                    : "text-[#24332C]/80 hover:bg-[#E3EFE6]/70"
                }`}
              >
                <Building2 className="h-4 w-4" />
                <span>{tr({ en: "Employer / HR ATS", hu: "Munkáltatói / HR ATS" })}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("pricing")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  activeTab === "pricing"
                    ? "bg-[#559477] text-white shadow-xs"
                    : "text-[#24332C]/80 hover:bg-[#E3EFE6]/70"
                }`}
              >
                <Award className="h-4 w-4" />
                <span>{tr({ en: "For employers & Pricing", hu: "Munkáltatóknak & Árak" })}</span>
              </button>
            </nav>

            {/* Right controls: Lang + Login/Account/Logout + Notifications Bell */}
            <div className="flex flex-wrap items-center gap-2">
              <LangSwitcher minimal />
              {userRole === "guest" ? (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setAuthModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#559477] hover:bg-[#467F65] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>{tr({ en: "Sign in / Register", hu: "Belépés / Regisztráció" })}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab(userRole)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#E3EFE6] hover:bg-[#DCE6DD] px-3 py-2 text-xs font-semibold text-[#24332C] transition cursor-pointer border border-[#DCE6DD]"
                    title={tr({ en: "My dashboard", hu: "Saját vezérlőpult" })}
                  >
                    <LogIn className="h-3.5 w-3.5 text-[#467F65]" />
                    <span className="hidden sm:inline">
                      {userRole === "candidate"
                        ? candidateProfile.name.split(" ")[0]
                        : employerAccount.company.split(" ")[0]}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#F2F5F0] hover:bg-[#FFE4E6] px-3 py-2 text-xs font-semibold text-[#24332C] hover:text-[#BE123C] transition cursor-pointer border border-[#DCE6DD]"
                    title={tr({ en: "Sign out of your account", hu: "Kijelentkezés a fiókból" })}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{tr({ en: "Sign out", hu: "Kilépés" })}</span>
                  </button>
                </>
              )}

              {/* Notification Bell */}
              <button
                type="button"
                onClick={() => {
                  setNotifDrawerOpen((v) => !v);
                  markAllNotificationsRead();
                }}
                className="relative flex items-center gap-1.5 rounded-xl bg-[#F2F5F0] hover:bg-[#E3EFE6] px-3 py-2 text-xs font-semibold text-[#24332C] transition cursor-pointer border border-[#DCE6DD]"
                title={tr({ en: "Notifications & sent emails", hu: "Értesítések és elküldött e-mailek" })}
              >
                <Bell className="h-4 w-4 text-[#467F65]" />
                {unreadCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#559477] px-1.5 text-[11px] font-bold text-white shadow">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── NOTIFICATIONS LOG DRAWER ── */}
      {notifDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
          <div className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-2xl border-l border-[#DCE6DD]">
            <div className="flex items-center justify-between bg-[#E3EFE6] px-6 py-4 text-[#24332C] border-b border-[#DCE6DD]">
              <div className="flex items-center gap-2.5">
                <Bell className="h-5 w-5 text-[#467F65]" />
                <div>
                  <h3 className="font-display text-base font-bold">
                    {tr({ en: "Sent notifications log", hu: "Küldött értesítések naplója" })} ({notifications.length})
                  </h3>
                  <p className="text-xs text-[#5C6F65]">
                    {tr({ en: "In-app notifications and copies of sent emails", hu: "Alkalmazáson belüli értesítések és az elküldött e-mailek másolata" })}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNotifDrawerOpen(false)}
                className="rounded-lg bg-white/70 p-1.5 text-[#24332C] hover:bg-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F2F5F0]">
              {notifications.length === 0 && (
                <div className="rounded-2xl bg-white p-6 text-center text-xs text-[#5C6F65] border border-[#DCE6DD]">
                  {tr({ en: "No notifications yet.", hu: "Még nincs értesítésed." })}
                </div>
              )}
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl bg-white p-4 shadow-xs border border-[#DCE6DD] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        n.type === "no_show" || n.type === "screening_rejected"
                          ? "bg-[#BE123C]/12 text-[#BE123C]"
                          : n.type === "interview"
                          ? "bg-[#15803D]/12 text-[#15803D]"
                          : n.type === "position_filled"
                          ? "bg-[#5C6F65]/15 text-[#5C6F65]"
                          : "bg-[#E3EFE6] text-[#24332C]"
                      }`}
                    >
                      {n.recipientRole === "candidate"
                        ? tr({ en: "To candidate", hu: "Munkavállalónak" })
                        : n.recipientRole === "employer"
                        ? tr({ en: "To employer / HR", hu: "Munkáltatónak / HR-nek" })
                        : tr({ en: "To both parties", hu: "Mindkét félnek" })}
                    </span>
                    <span className="text-xs text-[#5C6F65]">{n.createdAt}</span>
                  </div>
                  <h4 className="font-display text-sm font-bold text-[#24332C]">{n.subject}</h4>
                  <p className="text-xs text-[#24332C]/80 leading-relaxed">{n.message}</p>
                  <div className="flex items-center justify-between pt-1 border-t border-[#F2F5F0]">
                    <span className="text-[11px] text-[#5C6F65]">{tr({ en: "Recipient:", hu: "Címzett:" })} {n.recipientEmail}</span>
                    <button
                      type="button"
                      onClick={() => setPreviewEmailNotif(n)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#E3EFE6]/70 hover:bg-[#559477] hover:text-white px-3 py-1.5 text-xs font-semibold text-[#24332C] transition cursor-pointer"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>{tr({ en: "View email", hu: "E-mail megtekintése" })}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── SENT EMAIL PREVIEW MODAL ── */}
      {previewEmailNotif && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 sm:py-8 overflow-y-auto">
          <div className="w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl border border-[#DCE6DD] my-auto">
            <div className="flex items-center justify-between bg-[#E3EFE6] px-6 py-4 text-[#24332C] border-b border-[#DCE6DD]">
              <div className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-[#467F65]" />
                <span className="font-display font-bold text-sm">
                  {tr({ en: "Sent email notification", hu: "Elküldött e-mail értesítés" })}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewEmailNotif(null)}
                className="rounded-lg bg-white/70 p-1 text-[#24332C] hover:bg-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="rounded-xl bg-[#F2F5F0] p-3.5 text-xs space-y-1.5 border border-[#DCE6DD]">
                <div>
                  <strong className="text-[#467F65]">{tr({ en: "From:", hu: "Feladó:" })}</strong> {tr({ en: "ClearJob Transparent Notifier", hu: "ClearJob Transzparens Értesítő" })}{" "}
                  &lt;ertesites@clearjob.hu&gt;
                </div>
                <div>
                  <strong className="text-[#467F65]">{tr({ en: "To:", hu: "Címzett:" })}</strong>{" "}
                  {previewEmailNotif.recipientName} &lt;{previewEmailNotif.recipientEmail}&gt;
                </div>
                <div>
                  <strong className="text-[#467F65]">{tr({ en: "Subject:", hu: "Tárgy:" })}</strong> {previewEmailNotif.subject}
                </div>
              </div>
              <div className="rounded-2xl border border-[#DCE6DD] bg-white p-5 text-sm leading-relaxed whitespace-pre-line text-[#24332C]">
                {previewEmailNotif.emailBodyHtml}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setPreviewEmailNotif(null)}
                  className="rounded-xl bg-[#559477] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#467F65] cursor-pointer"
                >
                  {tr({ en: "Close", hu: "Bezárás" })}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 1. TAB: PUBLIKUS ÁLLÁSBÖRZE (KEZDŐLAP)                                */}
      {/* ===================================================================== */}
      {activeTab === "jobs" && (
        <main className="flex-1">
          {/* Hero Banner */}
          <section className="bg-gradient-to-b from-[#E3EFE6] to-[#FAFBF9] text-[#24332C] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-[#DCE6DD]">
            <div className="mx-auto max-w-7xl">
              <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-8 space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/80 border border-[#DCE6DD] px-3.5 py-1.5 text-xs font-semibold text-[#467F65]">
                    <ShieldCheck className="h-4 w-4 text-[#467F65]" />
                    <span>{tr({ en: "100% Transparent Job Platform & Mutual Accountability", hu: "100% Transzparens Állásportál & Kölcsönös Elszámoltathatóság" })}</span>
                  </div>
                  <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-[#24332C]">
                    {tr({ en: "No more unanswered applications —", hu: "Nincs több válasz nélküli jelentkezés —" })}{" "}
                    <span className="text-[#467F65]">
                      {tr({ en: "track where your CV stands in real time.", hu: "kövesd valós időben, hol tart az önéletrajzod." })}
                    </span>
                  </h1>
                  <p className="text-base sm:text-lg text-[#24332C]/80 max-w-2xl leading-relaxed">
                    {lang === "en" ? (
                      <>
                        On ClearJob every job posting publicly shows the employer's{" "}
                        <strong className="text-[#24332C]">committed feedback deadline</strong>, its{" "}
                        <strong className="text-[#24332C]">reliability rate</strong> and{" "}
                        <strong className="text-[#24332C]">concrete upfront criteria (zero keyword rejection)</strong>.
                      </>
                    ) : (
                      <>
                    A ClearJobon minden álláshirdetés mellett nyilvános a munkáltató{" "}
                    <strong className="text-[#24332C]">vállalt visszajelzési határideje</strong>, a{" "}
                    <strong className="text-[#24332C]">megbízhatósági rátája</strong> és a{" "}
                    <strong className="text-[#24332C]">konkrét előszűrő feltételek (nulla kulcsszavas kiszórás)</strong>.
                      </>
                    )}
                  </p>
                </div>

                {/* Live Transparency Metrics Card */}
                <div className="lg:col-span-4 rounded-2xl bg-white/85 backdrop-blur-md p-5 border border-[#DCE6DD] shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#467F65]">
                      {tr({ en: "Live account & platform status", hu: "Élő Fiók & Platform Státusz" })}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("register");
                        setAuthModalOpen(true);
                      }}
                      className="text-[11px] font-bold underline text-[#467F65] hover:text-[#24332C] cursor-pointer"
                    >
                      {tr({ en: "+ Register a new account", hu: "+ Új fiók regisztrációja" })}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#F2F5F0] p-3">
                      <div className="text-2xl font-display font-extrabold text-[#24332C]">100%</div>
                      <div className="text-[11px] text-[#5C6F65]">
                        {tr({ en: "Mandatory HR justification on rejection", hu: "Kötelező HR indoklás elutasításnál" })}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#F2F5F0] p-3">
                      <div className="text-2xl font-display font-extrabold text-[#467F65]">
                        0%
                      </div>
                      <div className="text-[11px] text-[#5C6F65]">
                        {tr({ en: "Keyword-based CV rejections", hu: "Kulcsszavas CV-kiszórás" })}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1 text-[#5C6F65]">
                    <span>{tr({ en: "Signed in as:", hu: "Bejelentkezve mint:" })}</span>
                    <span className="font-bold text-[#24332C]">
                      {userRole === "candidate"
                        ? candidateProfile.name
                        : userRole === "employer"
                        ? employerAccount.company
                        : tr({ en: "Guest (not signed in)", hu: "Vendég (Nincs belépve)" })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Search & Filter Bar */}
              <div className="mt-8 rounded-2xl bg-white p-4 sm:p-5 text-[#24332C] shadow-md border border-[#DCE6DD]">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
                  <div className="lg:col-span-5 relative">
                    <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[#467F65]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={tr({ en: "Job title, skill (e.g. React, Figma) or company...", hu: "Munkakör, készség (pl. React, Figma) vagy cég..." })}
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] pl-10 pr-4 py-2.5 text-sm text-[#24332C] placeholder:text-[#5C6F65] focus:border-[#559477] focus:outline-none"
                    />
                  </div>

                  <div className="lg:col-span-3">
                    <select
                      value={locationFilter}
                      onChange={(e) => setLocationFilter(e.target.value)}
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3 py-2.5 text-sm text-[#24332C] focus:border-[#559477] focus:outline-none"
                    >
                      <option value="Összes">{tr({ en: "All locations", hu: "Összes helyszín" })}</option>
                      <option value="Budapest">Budapest</option>
                      <option value="Távmunka">{workModeLabel("Távmunka")}</option>
                      <option value="Győr">Győr</option>
                      <option value="Debrecen">Debrecen</option>
                    </select>
                  </div>

                  <div className="lg:col-span-2">
                    <select
                      value={workModeFilter}
                      onChange={(e) => setWorkModeFilter(e.target.value)}
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3 py-2.5 text-sm text-[#24332C] focus:border-[#559477] focus:outline-none"
                    >
                      <option value="Összes">{tr({ en: "Work mode", hu: "Munkavégzés módja" })}</option>
                      <option value="Távmunka">{workModeLabel("Távmunka")}</option>
                      <option value="Hibrid">{workModeLabel("Hibrid")}</option>
                      <option value="Irodai">{workModeLabel("Irodai")}</option>
                    </select>
                  </div>

                  <div className="lg:col-span-2">
                    <select
                      value={minSalaryFilter}
                      onChange={(e) => setMinSalaryFilter(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3 py-2.5 text-sm text-[#24332C] focus:border-[#559477] focus:outline-none"
                    >
                      <option value={0}>{tr({ en: "All salary ranges", hu: "Összes bérsáv" })}</option>
                      <option value={800000}>{tr({ en: "Gross", hu: "Bruttó" })} 800 000 Ft+</option>
                      <option value={1000000}>{tr({ en: "Gross", hu: "Bruttó" })} 1 000 000 Ft+</option>
                      <option value={1200000}>{tr({ en: "Gross", hu: "Bruttó" })} 1 200 000 Ft+</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Job Listings Grid */}
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-[#24332C]">
                  {tr({ en: "Open positions with guaranteed feedback", hu: "Nyitott, garantált visszajelzésű pozíciók" })} ({filteredJobs.length})
                </h2>
                <p className="text-sm text-[#5C6F65]">
                  {tr({ en: "Click any posting to view concrete criteria and apply with 1 click.", hu: "Kattints bármelyik hirdetésre a konkrét feltételekért és a gyors jelentkezéshez." })}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#467F65] font-semibold bg-[#E3EFE6]/60 px-3.5 py-2 rounded-xl">
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {tr({ en: "No keyword-based CV rejection — you see every requirement upfront!", hu: "Nincs kulcsszavas CV-kiszórás — minden feltételt előre, tisztán látsz!" })}
                </span>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {filteredJobs.length === 0 && (
                <div className="md:col-span-2 rounded-2xl bg-white p-8 text-center text-sm text-[#5C6F65] border border-[#DCE6DD]">
                  {jobsLoading
                    ? tr({ en: "Loading job postings...", hu: "Álláshirdetések betöltése..." })
                    : jobs.length === 0
                    ? tr({ en: "No job postings available right now. Check back soon!", hu: "Jelenleg nincs elérhető álláshirdetés. Nézz vissza hamarosan!" })
                    : tr({ en: "No postings match your filters.", hu: "Nincs a szűrési feltételeknek megfelelő hirdetés." })}
                </div>
              )}
              {filteredJobs.map((job) => {
                const myApp = applications.find(
                  (a) => a.jobId === job.id && a.candidateId === candidateProfile.id
                );
                const isHighReliability = job.reliabilityRate >= 90;
                const questionCount = job.screeningQuestions?.length ?? 0;

                return (
                  <article
                    key={job.id}
                    onClick={() => setSelectedJobDetail(job)}
                    className={`group relative rounded-2xl bg-white p-6 shadow-xs border transition hover:shadow-lg cursor-pointer flex flex-col justify-between ${
                      job.isClosed
                        ? "border-[#5C6F65]/30 opacity-75"
                        : "border-[#DCE6DD] hover:border-[#559477]"
                    }`}
                  >
                    <div>
                      {/* Top row: Company avatar + Status / AI Pre-Test Badge */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E3EFE6] text-[#24332C] font-display font-bold text-base">
                            {job.companyLogoText}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold uppercase tracking-wider text-[#467F65]">
                                {job.company}
                              </span>
                              {isHighReliability && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#15803D]/10 px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                                  {tr({ en: "✓ Verified Transparent Company", hu: "✓ Hitelesített Transzparens Cég" })}
                                </span>
                              )}
                              <span className="text-xs text-[#5C6F65]">· {job.postedAt}</span>
                            </div>
                            <h3 className="font-display text-lg font-extrabold text-[#24332C] group-hover:text-[#467F65] transition">
                              {job.title}
                            </h3>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1.5">
                          {job.isClosed ? (
                            <span className="rounded-full bg-[#5C6F65]/15 px-3 py-1 text-xs font-bold text-[#5C6F65]">
                              {tr({ en: "Position filled / Closed", hu: "Pozíció betöltve / Lezárult" })}
                            </span>
                          ) : myApp ? (
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold border ${
                                STATUS_CONFIG_L[myApp.status].bgClass
                              } ${STATUS_CONFIG_L[myApp.status].textClass} ${
                                STATUS_CONFIG_L[myApp.status].borderClass
                              }`}
                            >
                              {tr({ en: "Applied:", hu: "Jelentkeztél:" })} {STATUS_CONFIG_L[myApp.status].shortLabel}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E3EFE6] border border-[#559477]/40 px-3 py-1 text-xs font-extrabold text-[#24332C]">
                              <ShieldCheck className="h-3.5 w-3.5 text-[#467F65]" />
                              <span>
                                {questionCount > 0
                                  ? tr({ en: `${questionCount} concrete question(s)`, hu: `${questionCount} konkrét kérdés` })
                                  : tr({ en: "Direct human review", hu: "Közvetlen HR átnézés" })}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Tags: Location, Mode, Salary (optional) */}
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F2F5F0] px-2.5 py-1 text-xs font-medium text-[#24332C]">
                          <MapPin className="h-3.5 w-3.5 text-[#467F65]" />
                          {job.location}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F2F5F0] px-2.5 py-1 text-xs font-medium text-[#24332C]">
                          {workModeLabel(job.workMode)}
                        </span>
                        {job.salaryRange ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[#E3EFE6]/70 px-3 py-1 text-xs font-bold text-[#24332C]">
                            {job.salaryRange}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[#F2F5F0] px-3 py-1 text-xs font-medium text-[#5C6F65]">
                            {tr({ en: "Salary: negotiable", hu: "Bérezés: megegyezés szerint" })}
                          </span>
                        )}
                      </div>

                      <p className="mt-3 text-xs sm:text-sm text-[#24332C]/75 line-clamp-2 leading-relaxed">
                        {job.description}
                      </p>
                    </div>

                    {/* Company Reliability & Response Time Meter */}
                    <div className="mt-5 pt-4 border-t border-[#F2F5F0] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                            isHighReliability
                              ? "bg-[#15803D]/12 text-[#15803D]"
                              : "bg-[#BE123C]/12 text-[#BE123C]"
                          }`}
                          title={tr({ en: "Verified score based on candidate feedback and interviews held", hu: "Munkavállalói visszajelzések és megtartott interjúk alapján számított hitelesített mutató" })}
                        >
                          {isHighReliability ? (
                            <ShieldCheck className="h-4 w-4" />
                          ) : (
                            <AlertTriangle className="h-4 w-4" />
                          )}
                          <span>{tr({ en: "Reliability rate:", hu: "Megbízhatósági ráta:" })} {job.reliabilityRate}%</span>
                          {job.reliabilityIncidents > 0 && (
                            <span className="underline">
                              ({job.reliabilityIncidents} {tr({ en: "reported missed interview(s)", hu: "jelzett elmaradt interjú" })})
                            </span>
                          )}
                        </span>

                        <span className="inline-flex items-center gap-1 rounded-xl bg-[#F2F5F0] px-2.5 py-1.5 text-xs font-semibold text-[#24332C]">
                          <Clock className="h-3.5 w-3.5 text-[#467F65]" />
                          <span>
                            {job.avgResponseTime
                              ? `${tr({ en: "Avg. response:", hu: "Átl. válasz:" })} ${job.avgResponseTime}`
                              : tr({
                                  en: `Response guarantee: within ${job.feedbackGuaranteeDays} business days`,
                                  hu: `Vállalt válasz: ${job.feedbackGuaranteeDays} munkanapon belül`,
                                })}
                          </span>
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#24332C] group-hover:text-[#467F65]">
                        <span>{tr({ en: "View & Apply", hu: "Megtekintés & Jelentkezés" })}</span>
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* ── COMPARISON SECTION: HAGYOMÁNYOS ÁLLÁSPORTÁLOK VS. CLEARJOB ── */}
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-12">
            <div className="rounded-3xl bg-white p-6 sm:p-10 shadow-xs border border-[#DCE6DD] space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="rounded-full bg-[#E3EFE6] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#24332C]">
                    {tr({ en: "Why are candidates and companies switching to ClearJob?", hu: "Miért váltanak a jelöltek és a cégek a ClearJobra?" })}
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#24332C] mt-2">
                    {tr({ en: "Traditional job boards vs. ClearJob Transparent ATS", hu: "Hagyományos állásportálok vs. ClearJob Transzparens ATS" })}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("pricing")}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#559477] hover:bg-[#467F65] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer"
                >
                  <span>{tr({ en: "View employer packages and pricing", hu: "Munkáltatói csomagok és árak megtekintése" })}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b-2 border-[#DCE6DD] text-[#24332C]">
                      <th className="py-3.5 px-4 font-display font-extrabold">{tr({ en: "Criterion", hu: "Szempont" })}</th>
                      <th className="py-3.5 px-4 font-display font-bold text-[#5C6F65]">
                        {tr({ en: "Traditional job boards", hu: "Hagyományos állásportálok" })}
                      </th>
                      <th className="py-3.5 px-4 font-display font-extrabold text-[#24332C] bg-[#E3EFE6]/40 rounded-t-xl">
                        {tr({ en: "✦ ClearJob.hu (Transparent ATS)", hu: "✦ ClearJob.hu (Transzparens ATS)" })}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F5F0]">
                    <tr>
                      <td className="py-3.5 px-4 font-bold">{tr({ en: "What happens after you apply?", hu: "Mi történik a jelentkezés után?" })}</td>
                      <td className="py-3.5 px-4 text-[#5C6F65]">
                        {tr({ en: "A \"black hole\" — 72% of applicants never hear back", hu: "„Fekete lyuk” — a pályázók 72%-a soha nem kap választ" })}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#15803D] bg-[#E3EFE6]/20">
                        {tr({ en: "✓ Real-time 5-step progress tracker + committed response time", hu: "✓ Valós idejű, 5 lépcsős folyamatkövető + vállalt válaszidő" })}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-bold">{tr({ en: "How rejections are handled", hu: "Elutasítás módja" })}</td>
                      <td className="py-3.5 px-4 text-[#5C6F65]">
                        {tr({ en: "Total silence (ghosting) or an empty template message months later", hu: "Teljes csend (ghosting) vagy üres sablonüzenet hónapok múlva" })}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#15803D] bg-[#E3EFE6]/20">
                        {tr({ en: "✓ Mandatory, constructive HR justification and instant notification", hu: "✓ Kötelező, építő szakmai HR indoklás és azonnali értesítés" })}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-bold">
                        {tr({ en: "Handling missed interviews (no-shows)", hu: "Elmaradt interjúk (No-show) kezelése" })}
                      </td>
                      <td className="py-3.5 px-4 text-[#5C6F65]">
                        {tr({ en: "No consequences for either the employer or the applicant", hu: "Nincs következménye sem a munkáltatóra, sem a pályázóra nézve" })}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#15803D] bg-[#E3EFE6]/20">
                        {tr({ en: "✓ Two-way \"No-show\" record & public reliability rate (%)", hu: "✓ Kétoldalú „Nem jelent meg” jegyzőkönyv & Nyilvános Megbízhatósági ráta (%)" })}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-bold">{tr({ en: "HR screening & ATS", hu: "HR előszűrés & ATS rendszer" })}</td>
                      <td className="py-3.5 px-4 text-[#5C6F65]">
                        {tr({ en: "Piles of emails or expensive, separately subscribed ATS software", hu: "Ömlesztett e-mailek vagy drága, külön előfizetéses ATS szoftver" })}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#15803D] bg-[#E3EFE6]/20">
                        {tr({ en: "✓ Visual Kanban ATS + custom concrete screening questions", hu: "✓ Vizuális Kanban ATS + egyedi konkrét előszűrő kérdések" })}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-bold">{tr({ en: "Posting fee for employers", hu: "Hirdetési díj munkáltatóknak" })}</td>
                      <td className="py-3.5 px-4 text-[#5C6F65]">
                        {tr({ en: "HUF 150,000 – 350,000 / job posting (without ATS)", hu: "150 000 – 350 000 Ft / álláshirdetés (ATS nélkül)" })}
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-[#24332C] bg-[#E3EFE6]/40 rounded-b-xl">
                        {tr({ en: "✓ From HUF 29,900 (including the full Kanban ATS and upfront screening!)", hu: "✓ 29 900 Ft-tól (teljes Kanban ATS és egyedi előszűréssel együtt!)" })}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* ===================================================================== */}
      {/* 2. TAB: MUNKAVÁLLALÓI VEZÉRLŐPULT (ÁTLÁTHATÓSÁG ÉS VISSZAJELZÉS)       */}
      {/* ===================================================================== */}
      {activeTab === "candidate" && (
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          {/* Candidate Top Welcome & Sub-navigation */}
          <div className="rounded-3xl bg-[#E3EFE6] p-6 sm:p-8 text-[#24332C] border border-[#DCE6DD] flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full bg-white px-3 py-0.5 text-xs font-bold text-[#24332C]">
                  {tr({ en: "Candidate dashboard", hu: "Munkavállalói Vezérlőpult" })}                </span>
                <span className="rounded-full bg-[#559477] px-3 py-0.5 text-xs font-bold text-white">
                  {reliabilityBadgeLabel(candidateProfile.internalWarnings.length)}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
                {tr({ en: "Welcome,", hu: "Üdv," })} {candidateProfile.name}!
              </h1>
              <p className="text-xs sm:text-sm text-[#5C6F65]">
                {candidateProfile.title ? `${candidateProfile.title} · ` : ""}
                {tr({ en: "Uploaded CV:", hu: "Feltöltött CV:" })}{" "}
                <strong className="text-[#24332C]">{cvLabel(candidateProfile.cvFileName)}</strong>
              </p>
              {candidateProfile.internalWarnings.length > 0 && (
                <div className="mt-2 rounded-xl bg-[#BE123C] px-3.5 py-2 text-xs font-semibold text-white">
                  {candidateProfile.internalWarnings.map((w, idx) => (
                    <div key={idx}>{w}</div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-2xl bg-white/80 p-1.5 border border-[#DCE6DD]">
                <button
                  type="button"
                  onClick={() => setCandidateSubTab("applications")}
                  className={`rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
                    candidateSubTab === "applications"
                      ? "bg-[#559477] text-white shadow-xs"
                      : "text-[#24332C]/80 hover:bg-white"
                  }`}
                >
                  {tr({ en: "Track my applications", hu: "Jelentkezéseim követése" })} ({myApplications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCandidateSubTab("profile")}
                  className={`rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
                    candidateSubTab === "profile"
                      ? "bg-[#559477] text-white shadow-xs"
                      : "text-[#24332C]/80 hover:bg-white"
                  }`}
                >
                  {tr({ en: "My profile & CV", hu: "Profilom & Önéletrajz" })}
                </button>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 hover:bg-[#FFE4E6] px-3.5 py-2.5 text-xs font-bold text-[#24332C] hover:text-[#BE123C] border border-[#DCE6DD] transition cursor-pointer"
                title={tr({ en: "Sign out of your account", hu: "Kijelentkezés a fiókból" })}
              >
                <LogOut className="h-4 w-4" />
                <span>{tr({ en: "Sign out", hu: "Kilépés" })}</span>
              </button>
            </div>
          </div>

          {/* SUB-TAB 1: JELENTKEZÉSEIM KÖVETÉSE */}
          {candidateSubTab === "applications" && (
            <div className="mt-8 space-y-6">
              {myApplications.length === 0 ? (
                <div className="rounded-3xl bg-white p-10 text-center border border-[#DCE6DD] space-y-3">
                  <Briefcase className="h-10 w-10 text-[#467F65] mx-auto" />
                  <h3 className="font-display text-xl font-extrabold text-[#24332C]">
                    {tr({ en: "You haven't submitted any applications with this profile yet", hu: "Még nincs beadott jelentkezésed ezzel a profillal" })}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C6F65] max-w-md mx-auto">
                    {tr({ en: "Open the public job board, review the concrete role criteria and apply with 1 click!", hu: "Nyisd meg a publikus állásbörzét, nézd meg a konkrét feltételeket, és jelentkezz 1 kattintással!" })}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("jobs")}
                    className="rounded-xl bg-[#559477] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#467F65] cursor-pointer"
                  >
                    {tr({ en: "Go to the job board →", hu: "Irany az Állásbörze →" })}
                  </button>
                </div>
              ) : (
                myApplications.map((app) => {
                  const job = jobs.find((j) => j.id === app.jobId);
                  const statusMeta = STATUS_CONFIG_L[app.status];
                  const currentStep = statusMeta.stepOrder;

                  const steps = [
                    { num: 1, title: STATUS_CONFIG_L.received.label },
                    { num: 2, title: STATUS_CONFIG_L.ai_screening.label },
                    { num: 3, title: STATUS_CONFIG_L.in_review.label },
                    { num: 4, title: STATUS_CONFIG_L.confirmed.label },
                    {
                      num: 5,
                      title:
                        app.status === "rejected"
                          ? tr({ en: "Rejected (with justification)", hu: "Elutasítva (Indoklással)" })
                          : app.status === "position_filled"
                          ? STATUS_CONFIG_L.position_filled.label
                          : app.status === "no_show"
                          ? STATUS_CONFIG_L.no_show.label
                          : tr({ en: "Final decision / Offer", hu: "Végső döntés / Ajánlat" }),
                    },
                  ];

                  return (
                    <div
                      key={app.id}
                      className="rounded-3xl bg-white p-6 sm:p-8 shadow-xs border border-[#DCE6DD] space-y-6"
                    >
                      {/* Header row */}
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F2F5F0] pb-5">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#467F65]">
                              {job?.company}
                            </span>
                            <span className="text-xs text-[#5C6F65]">
                              · {tr({ en: "Applied:", hu: "Jelentkezés ideje:" })} {app.appliedAt}
                            </span>
                            {(app.screeningAnswers?.length ?? 0) > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#E3EFE6] px-2.5 py-0.5 text-xs font-bold text-[#24332C]">
                                <ShieldCheck className="h-3 w-3 text-[#467F65]" />
                                {tr({ en: `${app.screeningAnswers!.length} criteria verified`, hu: `${app.screeningAnswers!.length} feltétel ellenőrizve` })}
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#24332C] mt-1">
                            {job?.title}
                          </h3>
                          <p className="text-xs text-[#5C6F65] mt-0.5">
                            {job?.location} · {job?.workMode ? workModeLabel(job.workMode) : ""}
                            {job?.salaryRange ? ` · ${job.salaryRange}` : ""}
                          </p>
                        </div>

                        {/* Current Status Badge */}
                        <div className="flex flex-col items-end gap-2">
                          <span
                            className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs sm:text-sm font-bold ${statusMeta.bgClass} ${statusMeta.textClass} ${statusMeta.borderClass}`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: statusMeta.colorHex }}
                            />
                            <span>{statusMeta.label}</span>
                          </span>
                          <span className="text-[11px] text-[#5C6F65]">
                            {tr({ en: "Last updated:", hu: "Utolsó frissítés:" })} {app.updatedAt}
                          </span>
                        </div>
                      </div>

                      {/* Visual Step-by-Step Progress Bar */}
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#467F65] mb-3">
                          {tr({ en: "Real-time selection progress tracker", hu: "Valós idejű kiválasztási folyamatjelző" })}
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-5">
                          {steps.map((s) => {
                            const isCompleted =
                              s.num < currentStep ||
                              (s.num === 5 &&
                                ["rejected", "position_filled", "no_show"].includes(app.status));
                            const isCurrent = s.num === currentStep;

                            let boxStyle = "bg-[#F2F5F0] border-[#DCE6DD] text-[#5C6F65]";
                            if (isCurrent) {
                              if (app.status === "confirmed") {
                                boxStyle = "bg-[#15803D] border-[#15803D] text-white shadow-md";
                              } else if (app.status === "in_review") {
                                boxStyle = "bg-[#B45309] border-[#B45309] text-white shadow-md";
                              } else if (
                                app.status === "rejected" ||
                                app.status === "no_show"
                              ) {
                                boxStyle = "bg-[#BE123C] border-[#BE123C] text-white shadow-md";
                              } else if (app.status === "position_filled") {
                                boxStyle = "bg-[#5C6F65] border-[#5C6F65] text-white shadow-md";
                              } else {
                                boxStyle = "bg-[#559477] border-[#559477] text-white shadow-md";
                              }
                            } else if (isCompleted) {
                              boxStyle = "bg-[#E3EFE6] border-[#559477]/40 text-[#24332C]";
                            }

                            return (
                              <div
                                key={s.num}
                                className={`rounded-2xl border p-3 transition flex flex-col justify-between ${boxStyle}`}
                              >
                                <div className="flex items-center justify-between text-[11px] font-bold opacity-80">
                                  <span>{tr({ en: `STEP ${s.num}`, hu: `${s.num}. LÉPÉS` })}</span>
                                  {isCompleted && <Check className="h-3.5 w-3.5" />}
                                </div>
                                <div className="mt-1 text-xs font-bold leading-snug">{s.title}</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Interactive Interview Slot Picker + Candidate "No-Show / Problem" Button */}
                      {(app.status === "confirmed" || app.status === "in_review") && job && (
                        <div className="rounded-2xl bg-[#F2F5F0] p-5 border border-[#DCE6DD] space-y-4">
                          {app.status === "confirmed" && (
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                <div className="flex items-center gap-2 text-sm font-bold text-[#15803D]">
                                  <Calendar className="h-4 w-4" />
                                  <span>
                                    {tr({ en: "Built-in interview scheduling calendar", hu: "Beépített Interjú Időpontegyeztető Naptár" })} ({job.company})
                                  </span>
                                </div>
                                {app.selectedInterviewSlot && (
                                  <span className="rounded-full bg-[#15803D] px-3 py-1 text-xs font-bold text-white">
                                    {tr({ en: "✓ Your booked slot:", hu: "✓ Lefoglalt időpontod:" })} {app.selectedInterviewSlot}
                                  </span>
                                )}
                              </div>
                              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                                {job.availableSlots.map((slot) => {
                                  const isSelected = app.selectedInterviewSlot === slot;
                                  return (
                                    <button
                                      key={slot}
                                      type="button"
                                      onClick={() => handleSelectInterviewSlot(app.id, slot)}
                                      className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold text-left transition cursor-pointer ${
                                        isSelected
                                          ? "bg-[#15803D] border-[#15803D] text-white shadow"
                                          : "bg-white border-[#DCE6DD] text-[#24332C] hover:border-[#559477]"
                                      }`}
                                    >
                                      <div>{slot}</div>
                                      <div className="text-[10px] opacity-80 mt-0.5">
                                        {isSelected ? tr({ en: "Selected", hu: "Kiválasztva" }) : tr({ en: "Click to book", hu: "Kattints a foglaláshoz" })}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Candidate Accountability Action: Report Employer No-Show / No Feedback */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#DCE6DD]">
                            <div className="text-xs text-[#24332C]/80">
                              <strong>{tr({ en: "Mutual accountability:", hu: "Kölcsönös elszámoltathatóság:" })}</strong>{" "}
                              {tr({ en: "Did the employer miss the scheduled interview, or has the promised feedback deadline passed?", hu: "A munkáltató nem jelent meg a leegyeztetett interjún, vagy lejárt az ígért visszajelzési határidő?" })}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setReportModalApp(app);
                                setReportReasonType("no_show");
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#BE123C]/12 hover:bg-[#BE123C] text-[#BE123C] hover:text-white border border-[#BE123C]/35 px-4 py-2 text-xs font-bold transition cursor-pointer"
                            >
                              <AlertTriangle className="h-4 w-4" />
                              <span>{tr({ en: "Problem / Employer did not show up", hu: "Probléma / Nem jelentek meg az interjún" })}</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Mandatory HR Feedback Box if Rejected */}
                      {app.status === "rejected" && app.hrRejectionReason && (
                        <div className="rounded-2xl bg-[#BE123C]/8 border border-[#BE123C]/30 p-4 space-y-1.5">
                          <div className="text-xs font-bold uppercase tracking-wider text-[#BE123C]">
                            {tr({ en: "Mandatory professional HR justification and feedback", hu: "Kötelező szakmai HR indoklás és visszajelzés" })}
                          </div>
                          <p className="text-sm text-[#24332C] leading-relaxed">
                            „{app.hrRejectionReason}”
                          </p>
                        </div>
                      )}

                      {/* No-Show / Incident Record Box */}
                      {app.status === "no_show" && app.noShowReason && (
                        <div className="rounded-2xl bg-[#BE123C]/12 border border-[#BE123C]/40 p-4 space-y-1.5">
                          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#BE123C]">
                            <AlertTriangle className="h-4 w-4" />
                            <span>
                              {tr({ en: "Transparency record – Interview missed / Closed with note", hu: "Transzparencia Jegyzőkönyv – Interjú elmaradt / Megjegyzéssel lezárva" })}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-[#24332C]">{app.noShowReason}</p>
                        </div>
                      )}

                      {/* Submitted concrete screening answers */}
                      {(app.screeningAnswers?.length ?? 0) > 0 && (
                        <details className="group rounded-2xl bg-[#F2F5F0] p-4 border border-[#DCE6DD]">
                          <summary className="flex items-center justify-between text-xs font-bold text-[#24332C] cursor-pointer">
                            <span>
                              {tr({
                                en: `✓ Your submitted screening answers (${app.screeningAnswers!.length})`,
                                hu: `✓ Beküldött előszűrő válaszaid (${app.screeningAnswers!.length})`,
                              })}
                            </span>
                            <span className="text-[#467F65] group-open:rotate-90 transition">→</span>
                          </summary>
                          <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            {app.screeningAnswers!.map((ans) => (
                              <div key={ans.questionId} className="rounded-xl bg-white p-3 border border-[#DCE6DD] text-xs">
                                <div className="font-semibold text-[#5C6F65]">{ans.question}</div>
                                <div className="font-bold text-[#24332C] mt-1">{ans.displayAnswer}</div>
                              </div>
                            ))}
                          </div>
                        </details>
                      )}

                      {/* Chronological Audit Timeline */}
                      <details className="group rounded-2xl bg-[#F2F5F0] p-4 border border-[#DCE6DD]">
                        <summary className="flex items-center justify-between text-xs font-bold text-[#24332C] cursor-pointer">
                          <span>
                            {tr({ en: "View full, immutable status log (", hu: "Teljes, módosíthatatlan státusznapló megtekintése (" })}
                            {app.timeline.length} {tr({ en: "events)", hu: "esemény)" })}
                          </span>
                          <span className="text-[#467F65] group-open:rotate-90 transition">→</span>
                        </summary>
                        <div className="mt-4 space-y-3 border-l-2 border-[#559477] pl-4">
                          {app.timeline.map((item, i) => (
                            <div key={i} className="text-xs space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-[#24332C]">{item.title}</span>
                                <span className="rounded-md bg-[#E3EFE6] px-2 py-0.5 text-[10px] font-bold text-[#24332C]">
                                  {actorLabel(item.actor)}
                                </span>
                                <span className="text-[#5C6F65]">{item.date}</span>
                              </div>
                              <p className="text-[#24332C]/80">{item.detail}</p>
                            </div>
                          ))}
                        </div>
                      </details>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* SUB-TAB 2: MUNKAVÁLLALÓI PROFIL & CV */}
          {candidateSubTab === "profile" && (
            <div className="mt-8 grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8 rounded-3xl bg-white p-6 sm:p-8 shadow-xs border border-[#DCE6DD] space-y-6">
                <div className="flex items-center justify-between border-b border-[#F2F5F0] pb-4">
                  <div>
                    <h2 className="font-display text-xl font-extrabold text-[#24332C]">
                      {tr({ en: "Editable CV profile & skills", hu: "Szerkeszthető Önéletrajz-adatlap & Készségek" })}
                    </h2>
                    <p className="text-xs text-[#5C6F65]">
                      {tr({ en: "These details are shared with HR during 1-click applications.", hu: "Ezeket az adatokat kapja meg a HR az 1-kattintásos jelentkezéskor." })}
                    </p>
                  </div>
                  <span className="rounded-xl bg-[#E3EFE6] px-3 py-1.5 text-xs font-bold text-[#24332C]">
                    {tr({ en: "Auto-save active", hu: "Automatikus mentés aktív" })}
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#24332C] mb-1">
                      {tr({ en: "Full name", hu: "Teljes név" })}
                    </label>
                    <input
                      type="text"
                      value={candidateProfile.name}
                      onChange={(e) =>
                        setCandidateProfile({ ...candidateProfile, name: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#24332C] mb-1">
                      {tr({ en: "Short headline / target area (optional)", hu: "Rövid bemutatkozó sor / célterület (opcionális)" })}
                    </label>
                    <input
                      type="text"
                      value={candidateProfile.title}
                      onChange={(e) =>
                        setCandidateProfile({ ...candidateProfile, title: e.target.value })
                      }
                      placeholder={tr({ en: "e.g. Open to marketing or operations roles", hu: "Pl. Nyitott vagyok marketing vagy operatív területre" })}
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#24332C] mb-1">
                      {tr({ en: "Experience (years)", hu: "Tapasztalat (év)" })}
                    </label>
                    <input
                      type="number"
                      value={candidateProfile.experienceYears}
                      onChange={(e) =>
                        setCandidateProfile({
                          ...candidateProfile,
                          experienceYears: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#24332C] mb-1">
                      {tr({ en: "Transparent salary expectation (gross)", hu: "Transzparens bérigény (Bruttó)" })}
                    </label>
                    <input
                      type="text"
                      value={candidateProfile.expectedSalary}
                      onChange={(e) =>
                        setCandidateProfile({
                          ...candidateProfile,
                          expectedSalary: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#24332C] mb-1">
                    {tr({ en: "Professional summary (visible to HR)", hu: "Szakmai bemutatkozás (HR számára látható)" })}
                  </label>
                  <textarea
                    rows={3}
                    value={candidateProfile.bio}
                    onChange={(e) =>
                      setCandidateProfile({ ...candidateProfile, bio: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] p-3.5 text-sm"
                  />
                </div>

                {/* Skills tag editor */}
                <div>
                  <label className="block text-xs font-bold text-[#24332C] mb-2">
                    {tr({ en: "Skill tags", hu: "Készség-címkék" })}
                  </label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {candidateProfile.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#E3EFE6] px-3 py-1.5 text-xs font-bold text-[#24332C]"
                      >
                        <span>{skill}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setCandidateProfile({
                              ...candidateProfile,
                              skills: candidateProfile.skills.filter((s) => s !== skill),
                            })
                          }
                          className="text-[#24332C]/60 hover:text-[#BE123C] cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSkillInput}
                      onChange={(e) => setNewSkillInput(e.target.value)}
                      placeholder={tr({ en: "Add a new skill (e.g. Node.js, Agile)...", hu: "Új készség hozzáadása (pl. Node.js, Agile)..." })}
                      className="flex-1 rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSkillInput.trim()) return;
                        setCandidateProfile({
                          ...candidateProfile,
                          skills: [...candidateProfile.skills, newSkillInput.trim()],
                        });
                        setNewSkillInput("");
                        showToast(tr({ en: "Skill added to your profile!", hu: "Készség hozzáadva a profilodhoz!" }));
                      }}
                      className="rounded-xl bg-[#559477] px-4 py-2 text-xs font-bold text-white hover:bg-[#467F65] cursor-pointer"
                    >
                      {tr({ en: "+ Add", hu: "+ Hozzáadás" })}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: CV File Upload & Experience History */}
              <div className="lg:col-span-4 space-y-6">
                <div className="rounded-3xl bg-white p-6 shadow-xs border border-[#DCE6DD] space-y-4">
                  <h3 className="font-display text-base font-extrabold text-[#24332C]">
                    {tr({ en: "Uploaded CV (PDF)", hu: "Feltöltött Önéletrajz (PDF)" })}
                  </h3>
                  <div className="rounded-2xl bg-[#F2F5F0] p-4 border border-[#DCE6DD] space-y-3">
                    <div className="flex items-center gap-3">
                      <FileText className="h-8 w-8 text-[#467F65] shrink-0" />
                      <div className="overflow-hidden">
                        <div className="text-xs font-bold text-[#24332C] truncate">
                          {cvLabel(candidateProfile.cvFileName)}
                        </div>
                        <div className="text-[11px] text-[#15803D] font-semibold">
                          {tr({ en: "✓ Ready for 1-click applications", hu: "✓ Kész az 1-kattintásos jelentkezésekhez" })}
                        </div>
                      </div>
                    </div>
                    <label className="flex items-center justify-center gap-2 rounded-xl bg-[#E3EFE6] hover:bg-[#467F65] hover:text-white px-3.5 py-2 text-xs font-bold text-[#24332C] transition cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{tr({ en: "Upload a new PDF CV", hu: "Új PDF önéletrajz feltöltése" })}</span>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleCvUpload(file);
                        }}
                      />
                    </label>
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#467F65]">
                      {tr({ en: "Previous professional experience", hu: "Korábbi szakmai tapasztalatok" })}
                    </div>
                    {candidateProfile.experienceHistory.map((exp, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-[#F2F5F0] p-3.5 border border-[#DCE6DD] space-y-1"
                      >
                        <div className="text-xs font-bold text-[#24332C]">{exp.role}</div>
                        <div className="text-[11px] font-semibold text-[#467F65]">
                          {exp.company} · {exp.period}
                        </div>
                        <p className="text-xs text-[#24332C]/80">{exp.highlights}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Honest General Motivation ("Ki vagyok én igazán?") */}
              <div className="lg:col-span-12 rounded-3xl bg-white p-6 sm:p-8 shadow-xs border border-[#DCE6DD] space-y-5">
                <div className="border-b border-[#F2F5F0] pb-4">
                  <span className="rounded-full bg-[#E3EFE6] px-3 py-1 text-[11px] font-bold text-[#24332C]">
                    {tr({
                      en: "No fake per-company cover letters",
                      hu: "Nincsenek cégre szabott sablon motivációs levelek",
                    })}
                  </span>
                  <h2 className="font-display text-xl font-extrabold text-[#24332C] mt-2">
                    {tr({
                      en: "Who am I really? — Honest general introduction",
                      hu: "Ki vagyok én igazán? — Általános, őszinte motivációs levél",
                    })}
                  </h2>
                  <p className="text-xs text-[#5C6F65] mt-1">
                    {tr({
                      en: "Write once what genuinely motivates you, what gives you energy, and what drains you. Employers see this together with your CV so you meet the right fit.",
                      hu: "Írd le egyszer őszintén, mi motivál téged, mit szeretsz a munkában és mit nem — így a munkáltató tényleg téged ismer meg a CV-d mellett.",
                    })}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#24332C] mb-1">
                    {tr({
                      en: "General motivation & what kind of environment brings out your best",
                      hu: "Általános motiváció (mi hajt téged a munkában, milyen közegben vagy elemében)",
                    })}
                  </label>
                  <textarea
                    rows={3}
                    value={candidateProfile.generalMotivation ?? ""}
                    onChange={(e) =>
                      setCandidateProfile({
                        ...candidateProfile,
                        generalMotivation: e.target.value,
                      })
                    }
                    placeholder={tr({
                      en: "e.g. I enjoy building practical things people actually use, working in a calm team where questions are answered openly...",
                      hu: "Pl. Akkor működöm a legjobban, ha látom a munkám értelmét, egyenes a kommunikáció, és van tere az önálló megoldásoknak...",
                    })}
                    className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] p-3.5 text-sm"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#15803D] mb-1">
                      {tr({
                        en: "What I enjoy / what energizes me at work",
                        hu: "Amit szeretek csinálni / ami feltölt",
                      })}
                    </label>
                    <textarea
                      rows={3}
                      value={candidateProfile.workLikes ?? ""}
                      onChange={(e) =>
                        setCandidateProfile({
                          ...candidateProfile,
                          workLikes: e.target.value,
                        })
                      }
                      placeholder={tr({
                        en: "e.g. Deep focus work, mentoring juniors, clear ownership, solving messy problems...",
                        hu: "Pl. Elmélyült problémamegoldás, közvetlen ügyfélkapcsolat, rendszerezés, átlátható felelősség...",
                      })}
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] p-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#BE123C] mb-1">
                      {tr({
                        en: "What I dislike / what drains me",
                        hu: "Amit nem szeretek / ami leszív",
                      })}
                    </label>
                    <textarea
                      rows={3}
                      value={candidateProfile.workDislikes ?? ""}
                      onChange={(e) =>
                        setCandidateProfile({
                          ...candidateProfile,
                          workDislikes: e.target.value,
                        })
                      }
                      placeholder={tr({
                        en: "e.g. Endless status meetings, micromanagement, vague expectations...",
                        hu: "Pl. Felesleges státuszmeetingek, mikromenedzsment, állandó kapkodás egyeztetés nélkül...",
                      })}
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] p-3.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Disguised Leadership & Communication Personality Assessment */}
              <div className="lg:col-span-12">
                <PersonalityAssessment
                  profile={candidateProfile.personalityProfile}
                  onComplete={(p) => {
                    setCandidateProfile((prev) => ({
                      ...prev,
                      personalityProfile: p,
                    }));
                    showToast(
                      tr({
                        en: "Your work-style profile is saved and attached to your applications!",
                        hu: "A munkastílus-profilod elkészült és elmentődött!",
                      })
                    );
                  }}
                />
              </div>
            </div>
          )}
        </main>
      )}

      {/* ===================================================================== */}
      {/* 3. TAB: MUNKÁLTATÓI / HR VEZÉRLŐPULT (ATS + AI ASSZISZTENS)            */}
      {/* ===================================================================== */}
      {activeTab === "employer" && (
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          {/* Employer Control Bar */}
          <div className="rounded-3xl bg-[#E3EFE6] p-6 sm:p-7 text-[#24332C] border border-[#DCE6DD] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-white px-3 py-0.5 text-xs font-bold text-[#24332C]">
                    {tr({ en: "Employer / HR Transparent ATS", hu: "Munkáltatói / HR Transzparens ATS" })}
                  </span>
                  <span className="rounded-full bg-[#559477] px-3 py-0.5 text-xs font-bold text-white">
                    {employerAccount.company} ({employerAccount.name}) · {employerAccount.reliabilityRate}% {tr({ en: "reliability rate", hu: "Megbízhatósági ráta" })}
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold mt-1.5">
                  {tr({ en: "Visual Applicant Tracking (ATS) & Transparent Screening", hu: "Vizuális Jelentkezőkezelő (ATS) & Konkrét Előszűrés" })}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingJob(null);
                    setJobForm({
                      title: "",
                      company: employerAccount.company,
                      location: "Budapest",
                      workMode: "Hibrid",
                      salaryMinText: "",
                      salaryMaxText: "",
                      salaryCurrency: "Ft",
                      description: "",
                      requirementsText: "",
                      benefitsText: "",
                      packageTier: "Pro Transparent ATS (59 900 Ft)",
                      basicCriteria: createDefaultBasicCriteria(),
                      customQuestions: [],
                    });
                    setJobModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#559477] hover:bg-[#467F65] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>{tr({ en: "Post a new job", hu: "Új álláshirdetés feladása" })}</span>
                </button>
              </div>
            </div>

            {/* Active Job Selector + Bulk Actions + View Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#DCE6DD]">
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs font-bold uppercase tracking-wider text-[#467F65]">
                  {tr({ en: "Selected posting:", hu: "Kiválasztott hirdetés:" })}
                </label>
                <select
                  value={selectedEmployerJobId}
                  onChange={(e) => setSelectedEmployerJobId(e.target.value)}
                  className="rounded-xl bg-white text-[#24332C] border border-[#DCE6DD] px-3.5 py-2 text-xs sm:text-sm font-bold shadow-xs"
                >
                  {myJobs.length === 0 && <option value="">{tr({ en: "You have no postings yet", hu: "Még nincs hirdetésed" })}</option>}
                  {myJobs.map((j) => {
                    const count = applications.filter((a) => a.jobId === j.id).length;
                    return (
                      <option key={j.id} value={j.id}>
                        {j.title} ({j.company}) — {count} {tr({ en: "applicant(s)", hu: "jelentkező" })}{" "}
                        {j.isClosed ? tr({ en: "[CLOSED]", hu: "[LEZÁRVA]" }) : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Bulk Action: Position Filled */}
                <button
                  type="button"
                  onClick={handleBulkPositionFilled}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] hover:bg-[#15803D]/90 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                  title={tr({ en: "Automatically sets every pending applicant to Position filled / Closed and notifies them", hu: "Minden függőben lévő jelentkező státuszát automatikusan Pozíció betöltve / Lezárult állapotra állítja és értesítést küld nekik" })}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{tr({ en: "Position filled (bulk close)", hu: "Pozíció betöltve (Tömeges lezárás)" })}</span>
                </button>

                {/* View Mode Tabs */}
                <div className="flex rounded-xl bg-white/80 p-1 border border-[#DCE6DD]">
                  <button
                    type="button"
                    onClick={() => setEmployerViewMode("kanban")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      employerViewMode === "kanban"
                        ? "bg-[#559477] text-white"
                        : "text-[#24332C]/75 hover:bg-white"
                    }`}
                  >
                    {tr({ en: "Kanban board", hu: "Kanban Tábla" })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmployerViewMode("candidate_list")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      employerViewMode === "candidate_list"
                        ? "bg-[#559477] text-white"
                        : "text-[#24332C]/75 hover:bg-white"
                    }`}
                  >
                    {tr({ en: "Candidate list", hu: "Jelöltlista" })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmployerViewMode("jobs_manage")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      employerViewMode === "jobs_manage"
                        ? "bg-[#559477] text-white"
                        : "text-[#24332C]/75 hover:bg-white"
                    }`}
                  >
                    {tr({ en: "Manage postings", hu: "Hirdetések kezelése" })}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* VIEW 1: KANBAN BOARD (Drag & Drop + 1-click transitions) */}
          {employerViewMode === "kanban" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C6F65]">
                <span>
                  <strong>{tr({ en: "Tip:", hu: "Tipp:" })}</strong>{" "}
                  {tr({ en: "Drag a candidate card (drag & drop) into any column, or use the quick status buttons on the card! Every change is instantly reflected on the Candidate dashboard and triggers an email notification.", hu: "Húzd át a jelölt kártyáját (Drag & Drop) bármelyik oszlopba, vagy használd a kártyán lévő gyors státuszgombokat! Minden változás azonnal frissül a Munkavállalói pultban és e-mail értesítést küld." })}
                </span>
                <span className="font-bold text-[#24332C]">
                  {tr({ en: `${employerApplications.length} applicant(s) in total for this posting`, hu: `Összesen ${employerApplications.length} pályázó ennél a hirdetésnél` })}
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 items-start">
                {KANBAN_ORDER.map((statusKey) => {
                  const meta = STATUS_CONFIG_L[statusKey];
                  const colApps = employerApplications.filter((a) => a.status === statusKey);

                  return (
                    <div
                      key={statusKey}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (!draggedAppId) return;
                        const app = applications.find((a) => a.id === draggedAppId);
                        if (app && app.status !== statusKey) {
                          if (statusKey === "no_show") {
                            handleEmployerMarkCandidateNoShow(app);
                          } else {
                            handleEmployerStatusChange(app, statusKey);
                          }
                        }
                        setDraggedAppId(null);
                      }}
                      className="rounded-2xl bg-white/80 p-3 border border-[#DCE6DD] shadow-2xs min-h-[420px] flex flex-col"
                    >
                      {/* Column Header */}
                      <div className="flex items-center justify-between gap-1.5 pb-2.5 mb-2.5 border-b border-[#F2F5F0]">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: meta.colorHex }}
                          />
                          <h3 className="font-display text-xs font-extrabold text-[#24332C]">
                            {meta.shortLabel}
                          </h3>
                        </div>
                        <span className="rounded-full bg-[#F2F5F0] px-2 py-0.5 text-[11px] font-bold text-[#24332C]">
                          {colApps.length}
                        </span>
                      </div>

                      {/* Candidate Cards in Column */}
                      <div className="space-y-3 flex-1">
                        {colApps.map((app) => (
                          <div
                            key={app.id}
                            draggable
                            onDragStart={() => setDraggedAppId(app.id)}
                            className="rounded-xl bg-white p-3.5 shadow-xs border border-[#DCE6DD] hover:border-[#559477] transition space-y-2.5 cursor-grab active:cursor-grabbing"
                          >
                            {/* Candidate Name & Screening Badge */}
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-display text-sm font-extrabold text-[#24332C]">
                                  {app.candidateName}
                                </div>
                                {app.candidateRole && (
                                  <div className="text-[11px] text-[#5C6F65] line-clamp-1">
                                    {app.candidateRole}
                                  </div>
                                )}
                              </div>
                              {(app.screeningAnswers?.length ?? 0) > 0 && (
                                <span
                                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#E3EFE6] px-2 py-0.5 text-[11px] font-extrabold text-[#24332C]"
                                  title={tr({ en: "Concrete screening criteria met", hu: "Teljesült konkrét előszűrő feltételek" })}
                                >
                                  <ShieldCheck className="h-3 w-3 text-[#467F65]" />
                                  {app.screeningAnswers!.length}/{app.screeningAnswers!.length}
                                </span>
                              )}
                            </div>

                            {(app.candidatePersonalityProfile || app.candidateGeneralMotivation) && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#E3EFE6]/60 px-2 py-0.5 text-[10px] font-bold text-[#24332C]">
                                {tr({ en: "✓ Personal & style profile", hu: "✓ Személyes & stílusprofil" })}
                              </span>
                            )}

                            {/* Skills chips */}
                            <div className="flex flex-wrap gap-1">
                              {app.candidateSkills.slice(0, 3).map((sk) => (
                                <span
                                  key={sk}
                                  className="rounded-md bg-[#F2F5F0] px-1.5 py-0.5 text-[10px] font-medium text-[#24332C]"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>

                            {/* Concrete Screening Answers Preview */}
                            <div className="rounded-lg bg-[#F2F5F0] p-2 text-[11px] text-[#24332C]/85 space-y-1">
                              <div className="font-bold text-[#467F65] flex items-center gap-1">
                                <ShieldCheck className="h-3 w-3" />
                                <span>{tr({ en: "Concrete answers:", hu: "Konkrét válaszok:" })}</span>
                              </div>
                              {(app.screeningAnswers?.length ?? 0) > 0 ? (
                                <div className="space-y-0.5">
                                  {app.screeningAnswers!.slice(0, 2).map((ans) => (
                                    <div key={ans.questionId} className="line-clamp-1">
                                      <strong>{ans.displayAnswer}</strong> · {ans.question}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="line-clamp-2 text-[#5C6F65]">
                                  {app.candidateExperienceYears} {tr({ en: "yrs exp.", hu: "év tap." })} · {app.candidateBio || app.candidateLocation}
                                </div>
                              )}
                            </div>

                            {app.selectedInterviewSlot && (
                              <div className="rounded-lg bg-[#15803D]/10 px-2 py-1 text-[10px] font-bold text-[#15803D]">
                                {app.selectedInterviewSlot}
                              </div>
                            )}

                            {app.candidateInternalWarning && (
                              <div className="rounded-lg bg-[#BE123C]/12 px-2 py-1 text-[10px] font-bold text-[#BE123C]">
                                {app.candidateInternalWarning}
                              </div>
                            )}

                            {/* Quick Status Selector + AI Details + HR No-Show button */}
                            <div className="pt-2 border-t border-[#F2F5F0] space-y-1.5">
                              <select
                                value={app.status}
                                onChange={(e) => {
                                  const next = e.target.value as ApplicationStatus;
                                  if (next === "no_show") {
                                    handleEmployerMarkCandidateNoShow(app);
                                  } else {
                                    handleEmployerStatusChange(app, next);
                                  }
                                }}
                                className="w-full rounded-lg border border-[#DCE6DD] bg-[#F2F5F0] px-2 py-1 text-[11px] font-bold text-[#24332C]"
                              >
                                {KANBAN_ORDER.map((st) => (
                                  <option key={st} value={st}>
                                    → {STATUS_CONFIG_L[st].shortLabel}
                                  </option>
                                ))}
                              </select>

                              <div className="flex items-center justify-between gap-1">
                                <button
                                  type="button"
                                  onClick={() => setSelectedCandidateModal(app)}
                                  className="flex-1 rounded-lg bg-[#E3EFE6]/60 hover:bg-[#E3EFE6] px-2 py-1 text-[10px] font-bold text-[#24332C] transition cursor-pointer"
                                >
                                  {tr({ en: "Answers & CV", hu: "Válaszok & CV" })}
                                </button>
                                {app.status !== "no_show" && (
                                  <button
                                    type="button"
                                    onClick={() => handleEmployerMarkCandidateNoShow(app)}
                                    className="rounded-lg bg-[#BE123C]/12 hover:bg-[#BE123C] text-[#BE123C] hover:text-white px-2 py-1 text-[10px] font-bold transition cursor-pointer"
                                    title={tr({ en: "HR flag: The candidate did not show up for the interview without prior notice", hu: "HR jelzés: A jelölt előzetes jelzés nélkül nem jelent meg az interjún" })}
                                  >
                                    {tr({ en: "No-show", hu: "Nem jelent meg" })}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 2: CANDIDATE LIST (CONCRETE ANSWERS) */}
          {employerViewMode === "candidate_list" && (
            <div className="space-y-4">
              {employerApplications.map((app, index) => (
                  <div
                    key={app.id}
                    className="rounded-2xl bg-white p-6 shadow-xs border border-[#DCE6DD] grid gap-6 lg:grid-cols-12 items-center"
                  >
                    <div className="lg:col-span-4 space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E3EFE6] text-xs font-bold text-[#24332C]">
                          #{index + 1}
                        </span>
                        {(app.screeningAnswers?.length ?? 0) > 0 && (
                          <span className="rounded-xl bg-[#E3EFE6] px-3 py-1 text-xs font-extrabold text-[#24332C]">
                            {tr({
                              en: `✓ ${app.screeningAnswers!.length}/${app.screeningAnswers!.length} criteria met`,
                              hu: `✓ ${app.screeningAnswers!.length}/${app.screeningAnswers!.length} feltétel teljesült`,
                            })}
                          </span>
                        )}
                        <span
                          className={`rounded-xl px-2.5 py-1 text-xs font-bold ${
                            STATUS_CONFIG_L[app.status].bgClass
                          } ${STATUS_CONFIG_L[app.status].textClass}`}
                        >
                          {STATUS_CONFIG_L[app.status].shortLabel}
                        </span>
                        {(app.candidatePersonalityProfile || app.candidateGeneralMotivation) && (
                          <span className="rounded-xl bg-[#F2F5F0] px-2.5 py-1 text-[11px] font-bold text-[#467F65]">
                            {tr({ en: "✓ Personal profile", hu: "✓ Személyes profil" })}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-lg font-extrabold text-[#24332C]">
                        {app.candidateName}
                      </h3>
                      <p className="text-xs text-[#5C6F65]">
                        {app.candidateRole ? `${app.candidateRole} · ` : ""}
                        {app.candidateExperienceYears} {tr({ en: "years of experience", hu: "év tapasztalat" })} ·{" "}
                        {app.candidateLocation}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {app.candidateSkills.map((s) => (
                          <span
                            key={s}
                            className="rounded-lg bg-[#F2F5F0] px-2 py-0.5 text-[11px] font-semibold text-[#24332C]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-5 rounded-2xl bg-[#F2F5F0] p-4 border border-[#DCE6DD] space-y-2 text-xs">
                      <div className="font-bold text-[#467F65] uppercase tracking-wider">
                        {tr({ en: "Concrete screening answers", hu: "Konkrét előszűrő válaszok" })}
                      </div>
                      {(app.screeningAnswers?.length ?? 0) > 0 ? (
                        <ul className="space-y-1.5">
                          {app.screeningAnswers!.map((ans) => (
                            <li key={ans.questionId} className="text-[#24332C]">
                              <span className="text-[#5C6F65]">{ans.question}:</span>{" "}
                              <strong>{ans.displayAnswer}</strong>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[#5C6F65]">
                          {app.candidateBio ||
                            tr({
                              en: "No screening questions configured for this posting — review profile & CV directly.",
                              hu: "Ehhez a hirdetéshez nem volt előszűrő kérdés — tekintsd meg a profilt és a CV-t.",
                            })}
                        </p>
                      )}
                    </div>

                    <div className="lg:col-span-3 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCandidateModal(app)}
                        className="rounded-xl bg-[#E3EFE6] px-4 py-2 text-xs font-bold text-[#24332C] hover:bg-[#467F65] hover:text-white cursor-pointer"
                      >
                        {tr({ en: "Answers & CV", hu: "Válaszok & CV" })}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEmployerStatusChange(app, "confirmed")}
                        className="rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#15803D]/90 cursor-pointer"
                      >
                        {tr({ en: "✓ Invite to interview (scheduling)", hu: "✓ Meghívás interjúra (Időpontegyeztetés)" })}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEmployerStatusChange(app, "rejected")}
                        className="rounded-xl bg-[#BE123C]/12 px-4 py-2 text-xs font-bold text-[#BE123C] hover:bg-[#BE123C] hover:text-white cursor-pointer"
                      >
                        {tr({ en: "✕ Reject (justification required)", hu: "✕ Elutasítás (Kötelező indoklással)" })}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEmployerMarkCandidateNoShow(app)}
                        className="rounded-xl border border-[#BE123C]/40 px-4 py-2 text-xs font-bold text-[#BE123C] hover:bg-[#BE123C]/10 cursor-pointer"
                      >
                        {tr({ en: "HR flag: Did not show up for the interview", hu: "HR jelzés: Nem jelent meg az interjún" })}
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {/* VIEW 3: MANAGE JOB POSTINGS */}
          {employerViewMode === "jobs_manage" && (
            <div className="grid gap-4 md:grid-cols-2">
              {myJobs.length === 0 && (
                <div className="md:col-span-2 rounded-2xl bg-white p-8 text-center text-sm text-[#5C6F65] border border-[#DCE6DD]">
                  {tr({ en: "You haven't posted any jobs yet. Click \"Post a new job\"!", hu: "Még nincs feladott álláshirdetésed. Kattints az „Új álláshirdetés feladása” gombra!" })}
                </div>
              )}
              {myJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-2xl bg-white p-6 shadow-xs border border-[#DCE6DD] flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#E3EFE6] px-3 py-0.5 text-xs font-bold text-[#24332C]">
                        {tr({ en: "Package:", hu: "Csomag:" })} {job.packageTier ?? "Pro Transparent ATS"}
                      </span>
                      <span
                        className={`text-xs font-bold ${
                          job.isClosed ? "text-[#5C6F65]" : "text-[#15803D]"
                        }`}
                      >
                        {job.isClosed ? tr({ en: "● Closed posting", hu: "● Lezárt hirdetés" }) : tr({ en: "● Active posting", hu: "● Aktív hirdetés" })}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-extrabold text-[#24332C] mt-2">
                      {job.title}
                    </h3>
                    <p className="text-xs text-[#5C6F65]">
                      {job.company} · {job.location}
                      {job.salaryRange ? ` · ${job.salaryRange}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F2F5F0]">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingJob(job);
                        const parsed = splitScreeningQuestions(job.screeningQuestions);
                        setJobForm({
                          title: job.title,
                          company: job.company,
                          location: job.location,
                          workMode: job.workMode,
                          salaryMinText: job.salaryMin > 0 ? String(job.salaryMin) : "",
                          salaryMaxText: job.salaryMax > 0 ? String(job.salaryMax) : "",
                          salaryCurrency:
                            job.salaryRange.includes("EUR") || job.salaryRange.includes("€")
                              ? "EUR"
                              : "Ft",
                          description: job.description,
                          requirementsText: job.requirements.join("\n"),
                          benefitsText: job.benefits.join("\n"),
                          packageTier: job.packageTier ?? "Pro Transparent ATS (59 900 Ft)",
                          basicCriteria: parsed.basic,
                          customQuestions: parsed.custom,
                        });
                        setJobModalOpen(true);
                      }}
                      className="rounded-xl bg-[#F2F5F0] hover:bg-[#E3EFE6] px-3.5 py-2 text-xs font-bold text-[#24332C] cursor-pointer"
                    >
                      {tr({ en: "Edit", hu: "Szerkesztés" })}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEmployerJobId(job.id);
                        setEmployerViewMode("kanban");
                      }}
                      className="rounded-xl bg-[#559477] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#467F65] cursor-pointer"
                    >
                      {tr({ en: "Manage applicants (Kanban) →", hu: "Jelentkezők kezelése (Kanban) →" })}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleJobClosed(job)}
                      className="rounded-xl bg-[#F2F5F0] hover:bg-[#E3EFE6] px-3.5 py-2 text-xs font-bold text-[#24332C] cursor-pointer"
                    >
                      {job.isClosed ? tr({ en: "Reopen", hu: "Újranyitás" }) : tr({ en: "Close", hu: "Lezárás" })}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteJob(job)}
                      className="rounded-xl bg-[#FFE4E6] hover:bg-[#BE123C] hover:text-white px-3.5 py-2 text-xs font-bold text-[#BE123C] cursor-pointer"
                    >
                      {tr({ en: "Delete", hu: "Törlés" })}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      )}

      {/* ===================================================================== */}
      {/* 4. TAB: MUNKÁLTATÓKNAK & ÁRAK + HITELESÍTETT MUNKÁLTATÓI BADGE          */}
      {/* ===================================================================== */}
      {activeTab === "pricing" && (
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="rounded-full bg-[#E3EFE6] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#24332C]">
              {tr({ en: "Transparent employer packages · No hidden costs", hu: "Átlátható Munkáltatói Csomagok · Rejtett költségek nélkül" })}
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#24332C]">
              {tr({ en: "Post where candidates", hu: "Hirdess ott, ahol a jelöltek" })}{" "}
              <span className="text-[#467F65]">{tr({ en: "trust your feedback", hu: "megbíznak a visszajelzésedben" })}</span>.
            </h1>
            <p className="text-sm sm:text-base text-[#5C6F65]">
              {tr({ en: "Instead of the HUF 150–350k posting fee of traditional job boards, on ClearJob you get the full visual Kanban ATS and upfront concrete screening included with your posting.", hu: "A hagyományos állásportálok 150–350 ezer forintos hirdetési díja helyett a ClearJobon a hirdetés mellé ajándékba kapod a teljes vizuális Kanban ATS-t és a konkrét kérdéses előszűrést." })}
            </p>
          </div>

          {/* 3 Pricing Cards */}
          <div className="grid gap-6 lg:grid-cols-3">
            {[
              {
                tier: "Start Transzparens (29 900 Ft)",
                name: tr({ en: "Start Transparent", hu: "Start Transzparens" }),
                price: "29 900 Ft",
                unit: tr({ en: "/ job posting (30 days)", hu: "/ álláshirdetés (30 nap)" }),
                badge: tr({ en: "Ideal for SMEs", hu: "KKV-knak ideális" }),
                featured: false,
                features: [
                  tr({ en: "30 days of featured placement on the public job board", hu: "30 napos kiemelt megjelenés a publikus állásbörzén" }),
                  tr({ en: "Visual Kanban applicant tracking (ATS) board", hu: "Vizuális Kanban jelentkezőkezelő (ATS) tábla" }),
                  tr({ en: "Real-time status tracking and automatic email notifications", hu: "Valós idejű státuszkövetés és automatikus e-mail értesítők" }),
                  tr({ en: "Mandatory HR feedback templates and \"Position filled\" bulk close", hu: "Kötelező HR visszajelzési sablonok és „Pozíció betöltve” tömeges zárás" }),
                ],
              },
              {
                tier: "Pro Transparent ATS (59 900 Ft)",
                name: "Pro Transparent ATS",
                price: "59 900 Ft",
                unit: tr({ en: "/ job posting (45 days)", hu: "/ álláshirdetés (45 nap)" }),
                badge: tr({ en: "Most popular choice", hu: "Legnépszerűbb választás" }),
                featured: true,
                features: [
                  tr({ en: "Everything in Start + 45 days of visibility", hu: "Minden a Start csomagból + 45 napos megjelenés" }),
                  tr({ en: "✓ Custom dealbreaker screening questions per posting", hu: "✓ Egyedi kizáró előszűrő kérdések minden hirdetéshez" }),
                  tr({ en: "✓ Pre-submission filtering + instant transparent candidate notice", hu: "✓ Beküldés előtti kizárás + azonnali transzparens jelölti értesítés" }),
                  tr({ en: "✓ Built-in interview booking calendar and \"No-show\" protection", hu: "✓ Beépített interjú-időpontfoglaló naptár és „Nem jelent meg” védelem" }),
                  tr({ en: "✓ \"Verified Transparent Employer\" badge on your company profile", hu: "✓ „Hitelesített Transzparens Munkáltató” jelvény a cégprofilodon" }),
                ],
              },
              {
                tier: "Enterprise (119 000 Ft)",
                name: tr({ en: "Enterprise Unlimited", hu: "Enterprise Korlátlan" }),
                price: "119 000 Ft",
                unit: tr({ en: "/ month (up to 5 active postings)", hu: "/ hó (akár 5 aktív hirdetés)" }),
                badge: tr({ en: "For growing teams", hu: "Növekvő csapatoknak" }),
                featured: false,
                features: [
                  tr({ en: "Up to 5 active job postings running in parallel", hu: "Akár 5 párhuzamosan futó aktív álláshirdetés" }),
                  tr({ en: "Unlimited custom screening questions & instant email workflows", hu: "Korlátlan egyedi előszűrő kérdések és automatikus e-mail értesítések" }),
                  tr({ en: "Simultaneous access for multiple HR staff / hiring managers", hu: "Több HR-es / szakmai vezető egyidejű hozzáférése" }),
                  tr({ en: "Embeddable \"Verified Transparent Employer\" widget for your own careers page", hu: "Beágyazható „Hitelesített Transzparens Munkáltató” widget a saját karrieroldaladra" }),
                ],
              },
            ].map((pkg) => (
              <div
                key={pkg.tier}
                className={`rounded-3xl p-7 flex flex-col justify-between border transition ${
                  pkg.featured
                    ? "bg-[#E3EFE6] text-[#24332C] border-[#559477] shadow-lg scale-[1.02]"
                    : "bg-white text-[#24332C] border-[#DCE6DD] shadow-xs"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        pkg.featured
                          ? "bg-[#559477] text-white"
                          : "bg-[#F2F5F0] text-[#467F65]"
                      }`}
                    >
                      {pkg.badge}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-extrabold">{pkg.name}</h3>
                  <div>
                    <span className="font-display text-4xl font-extrabold">{pkg.price}</span>
                    <span className="text-xs ml-1.5 text-[#5C6F65]">
                      {pkg.unit}
                    </span>
                  </div>

                  <ul className="space-y-2.5 pt-4 border-t border-current/10 text-xs sm:text-sm">
                    {pkg.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 mt-0.5 ${
                            pkg.featured ? "text-[#467F65]" : "text-[#15803D]"
                          }`}
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (userRole !== "employer") {
                      setAuthSelectedRole("employer");
                      setAuthMode(userRole === "guest" ? "register" : "login");
                      setAuthModalOpen(true);
                      showToast(tr({ en: "An employer account is required to post a job.", hu: "Hirdetés feladásához munkáltatói fiók szükséges." }));
                      return;
                    }
                    setEditingJob(null);
                    setJobForm({
                      title: "",
                      company: employerAccount.company,
                      location: "Budapest",
                      workMode: "Hibrid",
                      salaryMinText: "",
                      salaryMaxText: "",
                      salaryCurrency: "Ft",
                      description: "",
                      requirementsText: "",
                      benefitsText: "",
                      packageTier: pkg.tier,
                      basicCriteria: createDefaultBasicCriteria(),
                      customQuestions: [],
                    });
                    setJobModalOpen(true);
                  }}
                  className="mt-8 w-full rounded-2xl py-3.5 text-xs sm:text-sm font-extrabold transition cursor-pointer bg-[#559477] text-white hover:bg-[#467F65]"
                >
                  {tr({ en: "Choose package & post a job →", hu: "Csomag kiválasztása & Hirdetés feladása →" })}
                </button>
              </div>
            ))}
          </div>

          {/* Certified Transparent Employer Badge Showcase */}
          <div className="rounded-3xl bg-white p-8 shadow-xs border border-[#DCE6DD] grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-3">
              <span className="rounded-full bg-[#E3EFE6] px-3 py-1 text-xs font-bold text-[#467F65]">
                {tr({ en: "Free employer branding tool", hu: "Ingyenes Employer Branding Eszköz" })}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#24332C]">
                {tr({ en: "\"Verified Transparent Employer\" Certificate", hu: "„Hitelesített Transzparens Munkáltató” Tanúsítvány" })}
              </h2>
              <p className="text-sm text-[#24332C]/80 leading-relaxed">
                {lang === "en" ? (
                  <>
                    Any company that maintains a reliability rate above 90% on ClearJob (responds to applicants on time and attends every scheduled interview) receives the official, live-updating{" "}
                    <strong>ClearJob Transparency Certificate</strong>, which it can embed on its own website and LinkedIn page.
                  </>
                ) : (
                  <>
                Amelyik vállalat a ClearJobon 90% feletti Megbízhatósági rátát tart fenn (időben
                visszajelez a pályázóknak és megjelenik minden egyeztetett interjún), megkapja a
                hivatalos, élőben frissülő <strong>ClearJob Transzparencia Tanúsítványt</strong>,
                amelyet a saját weboldalába és LinkedIn oldalába is beágyazhat.
                  </>
                )}
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-gradient-to-br from-[#E3EFE6] to-[#F2F5F0] p-6 text-[#24332C] border border-[#559477]/35 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="h-7 w-7 text-[#467F65]" />
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-[#467F65]">
                        {tr({ en: "ClearJob.hu Verified Partner", hu: "ClearJob.hu Hitelesített Partner" })}
                      </div>
                      <div className="font-display text-base font-extrabold">
                        {employerAccount.company || tr({ en: "Your company", hu: "Az Ön vállalata" })}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-xl bg-[#559477] text-white px-3 py-1 text-sm font-extrabold">
                    {userRole === "employer" ? employerAccount.reliabilityRate : 100}%
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#DCE6DD] text-xs">
                  <div>
                    <span className="text-[#5C6F65] block text-[10px]">{tr({ en: "Committed response", hu: "Vállalt válaszidő" })}</span>
                    <strong>
                      {tr({
                        en: `Within ${employerAccount.feedbackGuaranteeDays || 3} business days`,
                        hu: `${employerAccount.feedbackGuaranteeDays || 3} munkanapon belül`,
                      })}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#5C6F65] block text-[10px]">
                      {tr({ en: "Feedback guarantee", hu: "Visszajelzési garancia" })}
                    </span>
                    <strong>{tr({ en: "100% (verified accountability)", hu: "100% (igazolt elszámoltathatóság)" })}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ===================================================================== */}
      {/* MODALS                                                                */}
      {/* ===================================================================== */}

      {/* 1. JOB DETAIL, CONCRETE SCREENING & 1-CLICK APPLICATION MODAL */}
      {selectedJobDetail && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 sm:py-8 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-[#DCE6DD] overflow-hidden my-auto">
            <div className="bg-[#E3EFE6] px-6 py-5 text-[#24332C] border-b border-[#DCE6DD] flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#5C6F65]">
                  <span>{selectedJobDetail.company}</span>
                  <span>·</span>
                  <span>
                    {selectedJobDetail.avgResponseTime
                      ? `${tr({ en: "Average response time:", hu: "Átlagos válaszidő:" })} ${selectedJobDetail.avgResponseTime}`
                      : tr({
                          en: `Feedback guarantee: within ${selectedJobDetail.feedbackGuaranteeDays} business days`,
                          hu: `Vállalt válaszidő: ${selectedJobDetail.feedbackGuaranteeDays} munkanapon belül`,
                        })}
                  </span>
                  <span>·</span>
                  <span>{tr({ en: "Reliability:", hu: "Megbízhatóság:" })} {selectedJobDetail.reliabilityRate}%</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold mt-1">
                  {selectedJobDetail.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJobDetail(null)}
                className="rounded-xl bg-white/70 p-1.5 text-[#24332C] hover:bg-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              <div className="flex flex-wrap gap-2">
                {selectedJobDetail.salaryRange ? (
                  <span className="rounded-xl bg-[#E3EFE6] px-3 py-1.5 text-xs font-extrabold text-[#24332C]">
                    {selectedJobDetail.salaryRange}
                  </span>
                ) : (
                  <span className="rounded-xl bg-[#F2F5F0] px-3 py-1.5 text-xs font-semibold text-[#5C6F65]">
                    {tr({ en: "Salary: negotiable", hu: "Bérezés: megegyezés szerint" })}
                  </span>
                )}
                <span className="rounded-xl bg-[#F2F5F0] px-3 py-1.5 text-xs font-semibold text-[#24332C]">
                  {selectedJobDetail.location} ({workModeLabel(selectedJobDetail.workMode)})
                </span>
              </div>

              {/* Concrete Screening Questions or Direct Human Review Box */}
              {(selectedJobDetail.screeningQuestions?.length ?? 0) > 0 ? (
                <ScreeningForm
                  questions={selectedJobDetail.screeningQuestions!}
                  answers={screeningDraftAnswers}
                  onChange={(next) => {
                    setScreeningDraftAnswers(next);
                    setScreeningMissingIds([]);
                    setScreeningFailed([]);
                  }}
                  missingIds={screeningMissingIds}
                  failedDealbreakers={screeningFailed}
                  disabled={selectedJobDetail.isClosed}
                />
              ) : (
                <div className="rounded-2xl bg-[#E3EFE6]/45 border border-[#559477]/40 p-4 flex items-start gap-3">
                  <ShieldCheck className="h-5 w-5 text-[#467F65] shrink-0 mt-0.5" />
                  <div className="text-xs text-[#24332C] space-y-1">
                    <div className="font-extrabold uppercase tracking-wider">
                      {tr({
                        en: "Direct human review — no keyword filtering",
                        hu: "Közvetlen HR átnézés — nincs kulcsszavas kiszórás",
                      })}
                    </div>
                    <p className="text-[#24332C]/80">
                      {tr({
                        en: "This role has no pre-screening dealbreakers. Your profile and CV go straight to human review.",
                        hu: "Ennél a pozíciónál nincs kizáró előszűrő kérdés. A profilod és az önéletrajzod közvetlenül emberi átnézésre kerül.",
                      })}
                    </p>
                  </div>
                </div>
              )}

              <p className="text-sm text-[#24332C]/85 leading-relaxed">
                {selectedJobDetail.description}
              </p>

              <div>
                <h4 className="font-display text-sm font-extrabold text-[#24332C] mb-2">
                  {tr({ en: "Requirements and key skills:", hu: "Elvárások és kulcskészségek:" })}
                </h4>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#24332C]/80 list-disc pl-5">
                  {selectedJobDetail.requirements.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-display text-sm font-extrabold text-[#24332C] mb-2">
                  {tr({ en: "What we offer:", hu: "Amit kínálunk:" })}
                </h4>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#24332C]/80 list-disc pl-5">
                  {selectedJobDetail.benefits.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>

              {/* 1-Click Apply Footer */}
              <div className="rounded-2xl bg-[#F2F5F0] p-4 border border-[#DCE6DD] flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs">
                  {userRole === "candidate" ? (
                    <>
                      <div className="font-bold text-[#24332C]">
                        {tr({ en: `1-click application as ${candidateProfile.name}`, hu: `1-Kattintásos Jelentkezés mint ${candidateProfile.name}` })}
                      </div>
                      <div className="text-[#467F65]">
                        {tr({ en: `Attached CV: ${cvLabel(candidateProfile.cvFileName)} · Guaranteed feedback within ${selectedJobDetail.feedbackGuaranteeDays} business days`, hu: `Csatolt CV: ${cvLabel(candidateProfile.cvFileName)} · Garantált visszajelzés ${selectedJobDetail.feedbackGuaranteeDays} munkanapon belül` })}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="font-bold text-[#24332C]">
                        {tr({ en: "Sign in or quick registration is required to apply", hu: "A jelentkezéshez bejelentkezés vagy gyors regisztráció szükséges" })}
                      </div>
                      <div className="text-[#5C6F65]">
                        {tr({ en: "Click Apply to sign in or upload a new CV!", hu: "Kattints a Jelentkezés gombra a belépéshez vagy új CV feltöltéséhez!" })}
                      </div>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  disabled={selectedJobDetail.isClosed}
                  onClick={() => handleApplyToJob(selectedJobDetail)}
                  className="rounded-xl bg-[#559477] hover:bg-[#467F65] disabled:opacity-50 px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-md transition cursor-pointer"
                >
                  {selectedJobDetail.isClosed
                    ? tr({ en: "Position closed", hu: "Pozíció lezárult" })
                    : userRole === "candidate"
                    ? (selectedJobDetail.screeningQuestions?.length ?? 0) > 0
                      ? tr({ en: "Check answers & Apply", hu: "Válaszok ellenőrzése és jelentkezés" })
                      : tr({ en: "Submit application (1 click)", hu: "Jelentkezés beküldése (1 kattintással)" })
                    : tr({ en: "Apply (Sign in / Register)", hu: "Jelentkezés (Belépés / Regisztráció)" })}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. FULL AUTHENTICATION & REGISTRATION MODAL (Login / Register + Role + PDF CV Upload) */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6">
          <div className="w-full max-w-lg max-h-[92vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-[#DCE6DD] overflow-hidden">
            {/* Modal Header */}
            <div className="shrink-0 bg-[#E3EFE6] px-6 py-4 text-[#24332C] border-b border-[#DCE6DD] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#467F65]">
                  {tr({ en: "ClearJob Authentication & Roles", hu: "ClearJob Hitelesítés & Szerepkörök" })}
                </span>
                <h3 className="font-display text-lg sm:text-xl font-extrabold">
                  {authMode === "login"
                    ? tr({ en: "Sign in to your account", hu: "Bejelentkezés a fiókodba" })
                    : tr({ en: "Register a new transparent account", hu: "Új Transzparens Fiók Regisztrációja" })}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="rounded-xl bg-white/70 p-1.5 text-[#24332C] hover:bg-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-5">
              {/* Mode Switcher: Bejelentkezés vs Regisztráció */}
              <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F2F5F0] p-1.5 border border-[#DCE6DD]">
                <button
                  type="button"
                  onClick={() => setAuthMode("login")}
                  className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                    authMode === "login"
                      ? "bg-[#559477] text-white shadow-xs"
                      : "text-[#5C6F65] hover:text-[#24332C]"
                  }`}
                >
                  {tr({ en: "Sign in", hu: "Bejelentkezés" })}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode("register")}
                  className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                    authMode === "register"
                      ? "bg-[#559477] text-white shadow-xs"
                      : "text-[#5C6F65] hover:text-[#24332C]"
                  }`}
                >
                  {tr({ en: "New registration", hu: "Új Regisztráció" })}
                </button>
              </div>

              {/* Role Selector: Munkavállaló vs Munkáltató / HR */}
              <div>
                <label className="block text-xs font-bold text-[#24332C] mb-2">
                  {tr({ en: "Choose your role:", hu: "Válaszd ki a szerepkörödet:" })}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAuthSelectedRole("candidate")}
                    className={`rounded-2xl border-2 p-3.5 text-left transition cursor-pointer ${
                      authSelectedRole === "candidate"
                        ? "border-[#559477] bg-[#E3EFE6]/60 text-[#24332C]"
                        : "border-[#DCE6DD] bg-white text-[#5C6F65]"
                    }`}
                  >
                    <div className="font-display text-xs sm:text-sm font-extrabold">
                      {tr({ en: "Candidate", hu: "Munkavállaló" })}
                    </div>
                    <div className="text-[11px] mt-0.5 opacity-85">
                      {tr({ en: "Job search, CV upload & real-time tracking", hu: "Álláskeresés, CV feltöltés & valós idejű követés" })}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthSelectedRole("employer")}
                    className={`rounded-2xl border-2 p-3.5 text-left transition cursor-pointer ${
                      authSelectedRole === "employer"
                        ? "border-[#559477] bg-[#E3EFE6]/60 text-[#24332C]"
                        : "border-[#DCE6DD] bg-white text-[#5C6F65]"
                    }`}
                  >
                    <div className="font-display text-xs sm:text-sm font-extrabold">
                      {tr({ en: "Employer / HR", hu: "Munkáltató / HR" })}
                    </div>
                    <div className="text-[11px] mt-0.5 opacity-85">
                      {tr({ en: "Job posting, Kanban ATS & transparent screening", hu: "Hirdetésfeladás, Kanban ATS & konkrét előszűrés" })}
                    </div>
                  </button>
                </div>
              </div>

              {authError && (
                <div className="mb-4 rounded-xl border border-[#FDA4AF] bg-[#FFF1F2] px-3.5 py-2.5 text-xs font-semibold text-[#BE123C]">
                  {authError}
                </div>
              )}
              {authInfo && (
                <div className="mb-4 rounded-xl border border-[#86EFAC] bg-[#F0FDF4] px-3.5 py-2.5 text-xs font-semibold text-[#15803D]">
                  {authInfo}
                </div>
              )}

              {/* LOGIN FORM */}
              {authMode === "login" && (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#24332C] mb-1">
                      {tr({ en: "Email address", hu: "E-mail cím" })}
                    </label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder={
                        authSelectedRole === "candidate"
                          ? tr({ en: "name@email.com", hu: "nev@email.hu" })
                          : tr({ en: "hr@company.com", hu: "hr@cegnev.hu" })
                      }
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#24332C] mb-1">{tr({ en: "Password", hu: "Jelszó" })}</label>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2.5 text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#559477] hover:bg-[#467F65] py-3 text-xs sm:text-sm font-extrabold text-white shadow transition cursor-pointer"
                  >
                    {authSelectedRole === "candidate" ? tr({ en: "Sign in as candidate →", hu: "Belépés Munkavállalóként →" }) : tr({ en: "Sign in as HR →", hu: "Belépés HR-ként →" })}
                  </button>

                </form>
              )}

              {/* REGISTRATION FORM */}
              {authMode === "register" && (
                <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-[#24332C] mb-1">
                        {tr({ en: "Full name *", hu: "Teljes név *" })}
                      </label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder={
                          authSelectedRole === "candidate" ? tr({ en: "e.g. Jane Smith", hu: "Pl. Nagy Eszter" }) : tr({ en: "e.g. John Miller", hu: "Pl. Kiss Péter" })
                        }
                        className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#24332C] mb-1">
                        {tr({ en: "Email address *", hu: "E-mail cím *" })}
                      </label>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder={
                          authSelectedRole === "candidate"
                            ? "eszter@email.hu"
                            : "hr@cegnev.hu"
                        }
                        className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#24332C] mb-1">
                      {tr({ en: "Password (min. 6 characters) *", hu: "Jelszó (min. 6 karakter) *" })}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={4}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2 text-xs"
                    />
                  </div>

                  {authSelectedRole === "candidate" ? (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-bold text-[#24332C] mb-1">
                            {tr({ en: "Experience (years)", hu: "Tapasztalat (év)" })}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={40}
                            value={regExpYears}
                            onChange={(e) => setRegExpYears(Number(e.target.value))}
                            className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#24332C] mb-1">
                            {tr({ en: "Salary expectation (optional)", hu: "Bérigény (opcionális)" })}
                          </label>
                          <input
                            type="text"
                            value={regSalary}
                            onChange={(e) => setRegSalary(e.target.value)}
                            placeholder={tr({ en: "e.g. EUR 2,500 gross", hu: "Pl. bruttó 850 000 Ft" })}
                            className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2 text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#24332C] mb-1">
                          {tr({ en: "Your main skills (comma-separated)", hu: "Fő készségeid (vesszővel elválasztva)" })}
                        </label>
                        <input
                          type="text"
                          value={regSkillsText}
                          onChange={(e) => setRegSkillsText(e.target.value)}
                          className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2 text-xs"
                        />
                      </div>

                      {/* PDF CV File Upload in Registration */}
                      <div className="rounded-2xl bg-[#F2F5F0] p-3.5 border border-dashed border-[#559477] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 text-xs">
                          <FileText className="h-6 w-6 text-[#467F65] shrink-0" />
                          <div>
                            <div className="font-bold text-[#24332C]">
                              {tr({ en: "CV (PDF):", hu: "Önéletrajz (PDF):" })} {regCvFileName || tr({ en: "None selected", hu: "Nincs kiválasztva" })}
                            </div>
                            <div className="text-[10px] text-[#5C6F65]">
                              {tr({ en: "Attached automatically to 1-click applications", hu: "Automatikusan csatolva az 1-kattintásos jelentkezésekhez" })}
                            </div>
                          </div>
                        </div>
                        <label className="rounded-xl bg-[#E3EFE6] hover:bg-[#467F65] hover:text-white px-3 py-1.5 text-xs font-bold text-[#24332C] transition cursor-pointer shrink-0">
                          {tr({ en: "Choose PDF", hu: "PDF kiválasztása" })}
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                regCvFileRef.current = file;
                                setRegCvFileName(file.name);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-bold text-[#24332C] mb-1">
                          {tr({ en: "Company name *", hu: "Vállalat neve *" })}
                        </label>
                        <input
                          type="text"
                          required
                          value={regCompanyName}
                          onChange={(e) => setRegCompanyName(e.target.value)}
                          placeholder={tr({ en: "e.g. FutureSoft Ltd.", hu: "Pl. FutureSoft Hungary Kft." })}
                          className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#24332C] mb-1">
                          {tr({ en: "Committed response time (business days)", hu: "Vállalt válaszidő (munkanap)" })}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={14}
                          value={regGuaranteeDays}
                          onChange={(e) => setRegGuaranteeDays(Number(e.target.value))}
                          className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#559477] hover:bg-[#467F65] py-3 text-xs sm:text-sm font-extrabold text-white shadow transition cursor-pointer"
                  >
                    {tr({ en: "Create account and sign in →", hu: "Fiók létrehozása és belépés →" })}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. CANDIDATE "REPORT EMPLOYER NO-SHOW / NO FEEDBACK" MODAL */}
      {reportModalApp && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 sm:py-8 overflow-y-auto">
          <form
            onSubmit={handleCandidateReportSubmit}
            className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-[#DCE6DD] space-y-5 my-auto"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#BE123C]">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="font-display text-lg font-extrabold">
                  {tr({ en: "Report employer misconduct / missed interview", hu: "Munkáltatói mulasztás / Elmaradt interjú jelentése" })}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReportModalApp(null)}
                className="rounded-lg p-1 text-[#5C6F65] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-[#24332C]/80 leading-relaxed">
              {lang === "en" ? (
                <>
                  Under ClearJob's mutual accountability guarantee, your report is recorded on the application, the company is notified, and it{" "}
                  <strong>automatically lowers the employer's public reliability rate</strong>{" "}
                  on the job board.
                </>
              ) : (
                <>
              A ClearJob kölcsönös elszámoltathatósági garanciája alapján a bejelentésed
              jegyzőkönyvként rögzül a jelentkezésnél, értesítést küld a cégnek, és{" "}
              <strong>automatikusan csökkenti a munkáltató nyilvános Megbízhatósági rátáját</strong>{" "}
              az állásbörzén.
                </>
              )}
            </p>

            <div className="space-y-2.5">
              <label className="flex items-start gap-2.5 rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] p-3.5 text-xs font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="reportType"
                  checked={reportReasonType === "no_show"}
                  onChange={() => setReportReasonType("no_show")}
                  className="mt-0.5"
                />
                <span>
                  {tr({ en: "The employer's representative did not show up for the scheduled interview without prior notice", hu: "A munkáltató képviselője előzetes jelzés nélkül nem jelent meg a leegyeztetett interjún" })}
                </span>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] p-3.5 text-xs font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="reportType"
                  checked={reportReasonType === "no_feedback"}
                  onChange={() => setReportReasonType("no_feedback")}
                  className="mt-0.5"
                />
                <span>{tr({ en: "The employer did not respond by the deadline stated in the posting", hu: "A munkáltató nem jelzett vissza a hirdetésben vállalt határidőig" })}</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#24332C] mb-1">
                {tr({ en: "Short note for the record (optional):", hu: "Rövid megjegyzés a jegyzőkönyvhöz (opcionális):" })}
              </label>
              <textarea
                rows={2}
                value={reportCustomNote}
                onChange={(e) => setReportCustomNote(e.target.value)}
                placeholder={tr({ en: "e.g. I waited 20 minutes in the Google Meet room, nobody joined...", hu: "Pl. 20 percet vártam a Google Meet szobában, senki nem csatlakozott..." })}
                className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] p-3 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReportModalApp(null)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-[#5C6F65] cursor-pointer"
              >
                {tr({ en: "Cancel", hu: "Mégse" })}
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#BE123C] px-5 py-2.5 text-xs font-bold text-white shadow hover:bg-[#BE123C]/90 cursor-pointer"
              >
                {tr({ en: "Record report & update company rating", hu: "Bejelentés rögzítése & Cégértékelés frissítése" })}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. HR MANDATORY REJECTION REASON MODAL */}
      {rejectModalApp && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 sm:py-8 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-[#DCE6DD] space-y-4 my-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-[#24332C]">
                {tr({ en: "Mandatory professional HR justification", hu: "Kötelező szakmai HR indoklás" })} ({rejectModalApp.candidateName})
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalApp(null)}
                className="rounded-lg p-1 text-[#5C6F65] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-[#5C6F65]">
              {tr({ en: "There are no rejections without justification on ClearJob. Please choose a template or write constructive feedback for the candidate:", hu: "A ClearJobon nincs indoklás nélküli elutasítás. Kérjük, válassz sablont vagy írj építő visszajelzést a jelöltnek:" })}
            </p>
            <textarea
              rows={4}
              value={rejectionReasonText}
              onChange={(e) => setRejectionReasonText(e.target.value)}
              className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] p-3.5 text-xs text-[#24332C]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalApp(null)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-[#5C6F65] cursor-pointer"
              >
                {tr({ en: "Cancel", hu: "Mégse" })}
              </button>
              <button
                type="button"
                disabled={!rejectionReasonText.trim()}
                onClick={() => {
                  handleEmployerStatusChange(
                    rejectModalApp,
                    "rejected",
                    rejectionReasonText.trim()
                  );
                  setRejectModalApp(null);
                }}
                className="rounded-xl bg-[#BE123C] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                {tr({ en: "Record rejection & send feedback", hu: "Elutasítás rögzítése & Visszajelzés küldése" })}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. CANDIDATE ANSWERS, PROFILE & CV MODAL (FOR HR) */}
      {selectedCandidateModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 sm:py-8 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-[#DCE6DD] space-y-5 my-auto max-h-[88vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                {(selectedCandidateModal.screeningAnswers?.length ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E3EFE6] px-3 py-1 text-xs font-extrabold text-[#24332C]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#467F65]" />
                    {tr({
                      en: `${selectedCandidateModal.screeningAnswers!.length} concrete answer(s) verified`,
                      hu: `${selectedCandidateModal.screeningAnswers!.length} konkrét válasz ellenőrizve`,
                    })}
                  </span>
                )}
                <h3 className="font-display text-xl font-extrabold text-[#24332C] mt-2">
                  {selectedCandidateModal.candidateName}
                </h3>
                <p className="text-xs text-[#5C6F65]">
                  {selectedCandidateModal.candidateRole ? `${selectedCandidateModal.candidateRole} · ` : ""}
                  {selectedCandidateModal.candidateExperienceYears} {tr({ en: "years of experience", hu: "év tapasztalat" })} ·{" "}
                  {selectedCandidateModal.candidateEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCandidateModal(null)}
                className="rounded-lg p-1 text-[#5C6F65] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F2F5F0] p-4 border border-[#DCE6DD] space-y-3 text-xs">
              <div className="font-bold text-[#467F65] uppercase tracking-wider">
                {tr({ en: "Concrete screening answers", hu: "Konkrét előszűrő válaszok" })}
              </div>
              {(selectedCandidateModal.screeningAnswers?.length ?? 0) > 0 ? (
                <div className="space-y-2">
                  {selectedCandidateModal.screeningAnswers!.map((ans) => (
                    <div key={ans.questionId} className="rounded-xl bg-white p-3 border border-[#DCE6DD]">
                      <div className="text-[11px] font-semibold text-[#5C6F65]">{ans.question}</div>
                      <div className="font-bold text-[#24332C] mt-0.5">{ans.displayAnswer}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[#5C6F65]">
                  {tr({
                    en: "No screening questions were attached to this application.",
                    hu: "Ehhez a jelentkezéshez nem tartoztak előszűrő kérdések.",
                  })}
                </p>
              )}
            </div>

            {selectedCandidateModal.candidateSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedCandidateModal.candidateSkills.map((sk) => (
                  <span
                    key={sk}
                    className="rounded-lg bg-[#E3EFE6]/60 px-2.5 py-1 text-[11px] font-semibold text-[#24332C]"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            )}

            <div className="text-xs text-[#24332C]/85 leading-relaxed">
              <strong>{tr({ en: "About:", hu: "Bemutatkozás:" })}</strong> {selectedCandidateModal.candidateBio}
            </div>

            {(selectedCandidateModal.candidateGeneralMotivation ||
              selectedCandidateModal.candidateWorkLikes ||
              selectedCandidateModal.candidateWorkDislikes) && (
              <div className="rounded-2xl bg-[#F2F5F0] p-4 border border-[#DCE6DD] space-y-3 text-xs">
                <div className="font-bold text-[#467F65] uppercase tracking-wider">
                  {tr({
                    en: "Who they really are — general motivation",
                    hu: "Ki ő igazán — általános motivációs levél",
                  })}
                </div>
                {selectedCandidateModal.candidateGeneralMotivation && (
                  <p className="text-[#24332C] leading-relaxed">
                    {selectedCandidateModal.candidateGeneralMotivation}
                  </p>
                )}
                {(selectedCandidateModal.candidateWorkLikes ||
                  selectedCandidateModal.candidateWorkDislikes) && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {selectedCandidateModal.candidateWorkLikes && (
                      <div className="rounded-xl bg-white p-3 border border-[#DCE6DD] space-y-1">
                        <div className="text-[11px] font-bold text-[#15803D]">
                          {tr({ en: "What energizes them", hu: "Amit szeret / ami feltölti" })}
                        </div>
                        <p className="text-[#24332C]/85">{selectedCandidateModal.candidateWorkLikes}</p>
                      </div>
                    )}
                    {selectedCandidateModal.candidateWorkDislikes && (
                      <div className="rounded-xl bg-white p-3 border border-[#DCE6DD] space-y-1">
                        <div className="text-[11px] font-bold text-[#BE123C]">
                          {tr({ en: "What drains them", hu: "Amit nem szeret / ami leszívja" })}
                        </div>
                        <p className="text-[#24332C]/85">{selectedCandidateModal.candidateWorkDislikes}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {selectedCandidateModal.candidatePersonalityProfile && (
              <PersonalityProfileCard
                profile={selectedCandidateModal.candidatePersonalityProfile}
                compact
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F2F5F0]">
              <button
                type="button"
                disabled={!selectedCandidateModal.candidateCvPath || cvOpeningId === selectedCandidateModal.id}
                onClick={() => void handleOpenCandidateCv(selectedCandidateModal)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#E3EFE6] hover:bg-[#467F65] hover:text-white disabled:opacity-50 px-4 py-2.5 text-xs font-bold text-[#24332C] transition cursor-pointer"
              >
                <FileText className="h-4 w-4" />
                <span>
                  {selectedCandidateModal.candidateCvPath
                    ? cvOpeningId === selectedCandidateModal.id
                      ? tr({ en: "Opening CV...", hu: "CV megnyitása..." })
                      : tr({ en: `Open / Download CV (${cvNameFromPath(selectedCandidateModal.candidateCvPath)})`, hu: `CV megnyitása / letöltése (${cvNameFromPath(selectedCandidateModal.candidateCvPath)})` })
                    : tr({ en: "No CV uploaded", hu: "Nincs feltöltött CV" })}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedCandidateModal(null)}
                className="rounded-xl bg-[#559477] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                {tr({ en: "Close", hu: "Bezárás" })}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. CREATE / EDIT JOB POSTING MODAL */}
      {jobModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6">
          <form
            onSubmit={handleSaveJobPosting}
            className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-[#DCE6DD] overflow-hidden"
          >
            <div className="shrink-0 flex items-center justify-between px-6 py-4 bg-[#E3EFE6] border-b border-[#DCE6DD]">
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#24332C]">
                {editingJob
                  ? tr({ en: "Edit job posting", hu: "Álláshirdetés szerkesztése" })
                  : tr({ en: "Post a new transparent job", hu: "Új transzparens álláshirdetés feladása" })}
              </h3>
              <button
                type="button"
                onClick={() => setJobModalOpen(false)}
                className="rounded-xl bg-white/70 hover:bg-white p-1.5 text-[#24332C] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-5">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[#24332C] mb-1">
                  {tr({ en: "Position title *", hu: "Pozíció megnevezése *" })}
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.title}
                  onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                  placeholder={tr({ en: "e.g. Senior Frontend Developer, Accountant", hu: "Pl. Senior Frontend Fejlesztő, Könyvelő" })}
                  className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#24332C] mb-1">{tr({ en: "Location *", hu: "Helyszín *" })}</label>
                <input
                  type="text"
                  required
                  value={jobForm.location}
                  onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                  className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#24332C] mb-1">
                  {tr({ en: "Work mode", hu: "Munkavégzés módja" })}
                </label>
                <select
                  value={jobForm.workMode}
                  onChange={(e) =>
                    setJobForm({
                      ...jobForm,
                      workMode: e.target.value as "Távmunka" | "Hibrid" | "Irodai",
                    })
                  }
                  className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-3 py-2 text-xs"
                >
                  <option value="Hibrid">{workModeLabel("Hibrid")}</option>
                  <option value="Távmunka">{workModeLabel("Távmunka")}</option>
                  <option value="Irodai">{workModeLabel("Irodai")}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#24332C] mb-1">
                  {tr({ en: "Salary range (optional)", hu: "Bérsáv (opcionális)" })}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    value={jobForm.salaryMinText}
                    onChange={(e) => setJobForm({ ...jobForm, salaryMinText: e.target.value })}
                    placeholder={tr({ en: "Min", hu: "Min" })}
                    className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-2.5 py-2 text-xs"
                  />
                  <span className="text-xs text-[#5C6F65]">–</span>
                  <input
                    type="number"
                    min={0}
                    value={jobForm.salaryMaxText}
                    onChange={(e) => setJobForm({ ...jobForm, salaryMaxText: e.target.value })}
                    placeholder={tr({ en: "Max", hu: "Max" })}
                    className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-2.5 py-2 text-xs"
                  />
                  <select
                    value={jobForm.salaryCurrency}
                    onChange={(e) =>
                      setJobForm({ ...jobForm, salaryCurrency: e.target.value as "Ft" | "EUR" })
                    }
                    className="rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] px-2 py-2 text-xs font-bold"
                  >
                    <option value="Ft">Ft</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#24332C] mb-1">
                {tr({ en: "Position description", hu: "Pozíció leírása" })}
              </label>
              <textarea
                rows={2}
                value={jobForm.description}
                onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                placeholder={tr({ en: "A short, clear summary of the role...", hu: "Rövid, átlátható összefoglaló a feladatkörről..." })}
                className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] p-3 text-xs"
              />
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[#24332C] mb-1">
                  {tr({ en: "Tasks & expectations (one per line)", hu: "Feladatok & elvárások (soronként egy)" })}
                </label>
                <textarea
                  rows={3}
                  value={jobForm.requirementsText}
                  onChange={(e) => setJobForm({ ...jobForm, requirementsText: e.target.value })}
                  placeholder={tr({ en: "e.g. Daily client communication\nManaging monthly reports", hu: "Pl. Napi kapcsolattartás ügyfelekkel\nHavi riportok készítése" })}
                  className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] p-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#24332C] mb-1">
                  {tr({ en: "What we offer (optional, one per line)", hu: "Amit kínálunk (opcionális, soronként egy)" })}
                </label>
                <textarea
                  rows={3}
                  value={jobForm.benefitsText}
                  onChange={(e) => setJobForm({ ...jobForm, benefitsText: e.target.value })}
                  placeholder={tr({ en: "e.g. Flexible working hours\nTraining budget", hu: "Pl. Rugalmas munkaidő\nKépzési keret" })}
                  className="w-full rounded-xl border border-[#DCE6DD] bg-[#F2F5F0] p-3 text-xs"
                />
              </div>
            </div>

            {/* 2-part Basic Requirements + up to 3 Custom Questions Builder */}
            <ScreeningBuilder
              basic={jobForm.basicCriteria}
              onBasicChange={(bc) => setJobForm({ ...jobForm, basicCriteria: bc })}
              customQuestions={jobForm.customQuestions}
              onCustomChange={(cq) => setJobForm({ ...jobForm, customQuestions: cq })}
              workMode={jobForm.workMode}
              hasSalary={Boolean(jobForm.salaryMinText.trim() || jobForm.salaryMaxText.trim())}
            />

            {/* Package Selector */}
            <div className="rounded-2xl bg-[#F2F5F0] p-4 border border-[#DCE6DD] space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#24332C]">
                <CreditCard className="h-4 w-4 text-[#467F65]" />
                <span>
                  {tr({ en: "Choose a posting package", hu: "Hirdetési csomag kiválasztása" })}
                </span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {[
                  {
                    name: "Start Transzparens (29 900 Ft)",
                    desc: tr({ en: "30 days of visibility + basic ATS tracking", hu: "30 napos megjelenés + Alap ATS követés" }),
                  },
                  {
                    name: "Pro Transparent ATS (59 900 Ft)",
                    desc: tr({ en: "Custom screening questions + Kanban + interview booking", hu: "Egyedi előszűrő kérdések + Kanban + Időpontfoglaló" }),
                  },
                  {
                    name: "Enterprise (119 000 Ft)",
                    desc: tr({ en: "Featured position + unlimited screening & team access", hu: "Kiemelt pozíció + Korlátlan előszűrés & csapat-hozzáférés" }),
                  },
                ].map((pkg) => (
                  <button
                    key={pkg.name}
                    type="button"
                    onClick={() => setJobForm({ ...jobForm, packageTier: pkg.name })}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      jobForm.packageTier === pkg.name
                        ? "bg-[#559477] border-[#559477] text-white shadow"
                        : "bg-white border-[#DCE6DD] text-[#24332C]"
                    }`}
                  >
                    <div className="text-xs font-bold">{pkg.name}</div>
                    <div className="text-[10px] opacity-80 mt-1">{pkg.desc}</div>
                  </button>
                ))}
              </div>
            </div>
            </div>

            <div className="shrink-0 flex justify-end gap-2.5 px-6 py-4 bg-[#FAFBF9] border-t border-[#DCE6DD]">
              <button
                type="button"
                onClick={() => setJobModalOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-[#5C6F65] hover:bg-[#F2F5F0] cursor-pointer"
              >
                {tr({ en: "Cancel", hu: "Mégse" })}
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#559477] hover:bg-[#467F65] px-6 py-2.5 text-xs font-bold text-white shadow-xs cursor-pointer"
              >
                {editingJob
                  ? tr({ en: "Save changes", hu: "Módosítások mentése" })
                  : tr({ en: "Publish job posting", hu: "Álláshirdetés közzététele" })}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-12 border-t border-[#E3EFE6] bg-[#FAFBF9] py-6 px-4 text-center text-xs text-[#5C6F65]">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ClearJobLogo size="sm" />
            <span className="font-medium text-[#5C6F65]">
              {tr({ en: "The 100% transparent job platform & question-based ATS", hu: "100%-ban transzparens állásportál és kérdés-alapú ATS rendszer" })}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span>© {new Date().getFullYear()} ClearJob.hu</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
