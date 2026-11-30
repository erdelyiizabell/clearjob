import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Briefcase,
  Search,
  MapPin,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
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
  STATUS_CONFIG,
} from "./data/mockData";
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

type UserRole = "guest" | "candidate" | "employer";
type ActiveTab = "jobs" | "candidate" | "employer" | "pricing";

interface EmployerAccount {
  name: string;
  email: string;
  company: string;
  logoText: string;
  feedbackGuaranteeDays: number;
}

const EMPTY_EMPLOYER_ACCOUNT: EmployerAccount = {
  name: "",
  email: "",
  company: "",
  logoText: "",
  feedbackGuaranteeDays: 3,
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

export default function App() {
  // Auth + Core Data State (Supabase)
  const [session, setSession] = useState<Session | null>(null);
  const uid = session?.user.id ?? null;
  const [userRole, setUserRole] = useState<UserRole>("guest");
  const [profileLoaded, setProfileLoaded] = useState(false);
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
  const [regTitle, setRegTitle] = useState("");
  const [regExpYears, setRegExpYears] = useState(0);
  const [regSalary, setRegSalary] = useState("");
  const [regSkillsText, setRegSkillsText] = useState("");
  const [regCvFileName, setRegCvFileName] = useState("Nincs kiválasztva");
  // Employer specific reg fields
  const [regCompanyName, setRegCompanyName] = useState("");
  const [regGuaranteeDays, setRegGuaranteeDays] = useState(3);

  // UI & Filter state (Public Job Board)
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("Összes");
  const [workModeFilter, setWorkModeFilter] = useState("Összes");
  const [experienceFilter, setExperienceFilter] = useState("Összes");
  const [minSalaryFilter, setMinSalaryFilter] = useState<number>(0);
  const [selectedJobDetail, setSelectedJobDetail] = useState<JobPosting | null>(null);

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
  const [employerViewMode, setEmployerViewMode] = useState<"kanban" | "ai_list" | "jobs_manage">(
    "kanban"
  );
  const [sortByAiScore, setSortByAiScore] = useState<boolean>(false);
  const [draggedAppId, setDraggedAppId] = useState<string | null>(null);
  const [selectedCandidateModal, setSelectedCandidateModal] = useState<ApplicationItem | null>(
    null
  );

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
    experienceLevel: "Senior" as "Junior" | "Medior" | "Senior" | "Lead",
    salaryRange: "Bruttó 1 100 000 – 1 400 000 Ft / hó",
    salaryMin: 1100000,
    salaryMax: 1400000,
    description: "",
    requirementsText:
      "React és TypeScript magas szintű ismerete\nAgilis csapatmunka\nMinimum 3-4 év tapasztalat",
    packageTier: "Pro AI ATS (59 900 Ft)",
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
        { ...notif, id: `local-${Date.now()}`, createdAt: "Épp most", read: false },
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
    const u = s.user;
    let p = await fetchProfile(u.id);
    if (!p) {
      showToast("A profilod nem található. Kérjük, vedd fel a kapcsolatot az ügyfélszolgálattal.");
      return;
    }
    const meta = (u.user_metadata ?? {}) as Record<string, unknown>;

    // Regisztrációkor megadott jelölti extra mezők mentése (egyszer, ha még üres)
    if (p.role === "candidate" && !p.title && typeof meta.title === "string" && meta.title) {
      const patch = {
        title: meta.title,
        experience_years: Number(meta.experience_years) || 0,
        expected_salary: String(meta.expected_salary ?? ""),
        skills: Array.isArray(meta.skills) ? (meta.skills as string[]) : [],
        bio: String(meta.bio ?? ""),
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
          subject: "🌿 Üdvözlünk a ClearJobon! A profilod elkészült",
          message: `Sikeres regisztráció (${p.name}). Az AI Előteszt mostantól aktív minden álláshirdetésnél!`,
          emailBodyHtml: `Kedves ${p.name}!\n\nKöszönjük, hogy regisztráltál a ClearJob.hu 100%-ban transzparens állásportálra!\n\n• Regisztrált pozíció: ${p.title ?? ""}\n• Feltöltött önéletrajz: ${cvNameFromPath(p.cv_path) || "még nincs"}\n• Készségek: ${(p.skills ?? []).join(", ")}\n\nMostantól egyetlen kattintással jelentkezhetsz a nyitott pozíciókra, és valós időben követheted, hol tart az önéletrajzod.\n\nÜdvözlettel,\nClearJob Csapat`,
          type: "status_change",
        });
      } else {
        pushNotificationFor(u.id, me, {
          recipientRole: "employer",
          recipientName: `${p.name} (${p.company_name})`,
          recipientEmail: p.email,
          subject: `🏢 Munkáltatói ATS fiók aktiválva: ${p.company_name}`,
          message: `Sikeres munkáltatói regisztráció. Induló Megbízhatósági ráta: 100% (Vállalt válaszidő: ${fdays} munkanap).`,
          emailBodyHtml: `Kedves ${p.name}!\n\nÜdvözöljük a(z) ${p.company_name} csapatát a ClearJob.hu Transzparens ATS rendszerében!\n\n• Vállalt visszajelzési garancia: ${fdays} munkanap\n• Induló Céges Megbízhatósági ráta: 100%\n\nA Munkáltatói vezérlőpulton mostantól feladhatja első transzparens álláshirdetését, és használhatja az AI Toborzási Asszisztenst.\n\nÜdvözlettel,\nClearJob B2B Csapat`,
          type: "status_change",
        });
      }
      await supabase.auth.updateUser({ data: { welcome_sent: true } });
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
      { ...notif, id: `local-${Date.now()}`, createdAt: "Épp most", read: false },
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

  // Jelölt profil automatikus mentése (debounce)
  useEffect(() => {
    if (!uid || userRole !== "candidate" || !profileLoaded) return;
    if (skipProfileSaveRef.current) {
      skipProfileSaveRef.current = false;
      return;
    }
    const t = setTimeout(() => {
      supabase
        .from("profiles")
        .update(candidateToProfileRow(candidateProfile))
        .eq("id", uid)
        .then(({ error }) => {
          if (error) showToast(`Profil mentése sikertelen: ${error.message}`);
        });
    }, 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateProfile]);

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
    showToast("Sikeresen kijelentkeztél.");
  };

  const persistApp = async (id: string, patch: Partial<ApplicationItem>) => {
    const { error } = await supabase.from("applications").update(appToRow(patch)).eq("id", id);
    if (error) {
      showToast(`Mentési hiba: ${error.message}`);
      fetchApplications().then(setApplications);
    }
  };

  const applyLocalAppPatch = (id: string, patch: Partial<ApplicationItem>) => {
    setApplications((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: "Épp most" } : a))
    );
  };

  // Helper: Live AI CV Pre-Test score & matched skills for any job posting
  const computeAiPreTest = (job: JobPosting) => {
    const existingApp = applications.find(
      (a) => a.jobId === job.id && a.candidateId === candidateProfile.id
    );
    const haystack = (
      job.title +
      " " +
      job.description +
      " " +
      job.requirements.join(" ")
    ).toLowerCase();

    const matchedSkills = candidateProfile.skills.filter((skill) => {
      const token = skill.toLowerCase().split(" ")[0];
      return haystack.includes(token);
    });

    const score = existingApp
      ? existingApp.aiMatchScore
      : Math.min(97, Math.max(68, 70 + matchedSkills.length * 6));

    return {
      score,
      matchedSkills:
        matchedSkills.length > 0
          ? matchedSkills
          : candidateProfile.skills.slice(0, 2),
      tip:
        score >= 88
          ? "Kiemelkedő illeszkedés! A szakmai tapasztalatod és készségeid a jelöltek felső 10%-ába sorolnak."
          : "Jó alap-illeszkedés. A motivációs profilodban érdemes kiemelni a releváns projekt-tapasztalatokat.",
    };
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
      setAuthError(translateAuthError(error.message));
      return;
    }
    const role = data.user?.user_metadata?.role === "employer" ? "employer" : "candidate";
    setLoginPassword("");
    setAuthModalOpen(false);
    showToast("Sikeres bejelentkezés!");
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
      setAuthError("Kérjük, add meg a vállalat nevét!");
      return;
    }
    if (regPassword.length < 6) {
      setAuthError("A jelszónak legalább 6 karakter hosszúnak kell lennie.");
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
                title: regTitle.trim(),
                experience_years: Number(regExpYears) || 0,
                expected_salary: regSalary.trim(),
                skills: parsedSkills,
                bio: regTitle.trim()
                  ? `${regExpYears} év szakmai tapasztalattal rendelkező ${regTitle.trim()}.`
                  : "",
              }
            : { feedback_guarantee_days: Number(regGuaranteeDays) || 3 }),
        },
      },
    });
    setAuthBusy(false);
    if (error) {
      setAuthError(translateAuthError(error.message));
      return;
    }
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setAuthError("Ezzel az e-mail címmel már regisztráltak. Jelentkezz be!");
      setAuthMode("login");
      setLoginEmail(email);
      return;
    }
    setRegPassword("");
    if (data.session) {
      setAuthModalOpen(false);
      showToast("Fiók létrehozva, sikeresen bejelentkeztél!");
      if (!(isCand && pendingApplyJob)) setActiveTab(authSelectedRole);
    } else {
      setAuthMode("login");
      setLoginEmail(email);
      setAuthInfo(
        `Megerősítő e-mailt küldtünk a(z) ${email} címre. Kattints a levélben található linkre, majd jelentkezz be.`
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
      const matchesExp =
        experienceFilter === "Összes" || job.experienceLevel === experienceFilter;
      const matchesSal = job.salaryMax >= minSalaryFilter;
      return matchesQuery && matchesLoc && matchesMode && matchesExp && matchesSal;
    });
  }, [jobs, searchQuery, locationFilter, workModeFilter, experienceFilter, minSalaryFilter]);

  // Applications for current candidate
  const myApplications = useMemo(() => {
    return applications.filter((a) => a.candidateId === candidateProfile.id);
  }, [applications, candidateProfile.id]);

  // Applications for selected employer job
  const employerApplications = useMemo(() => {
    const list = applications.filter((a) => a.jobId === selectedEmployerJobId);
    if (sortByAiScore) {
      return [...list].sort((a, b) => b.aiMatchScore - a.aiMatchScore);
    }
    return list;
  }, [applications, selectedEmployerJobId, sortByAiScore]);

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
      showToast("Munkáltatói fiókból nem adhatsz be jelentkezést. Jelentkezz be munkavállalói fiókkal!");
      return;
    }
    if (job.isClosed) {
      showToast("Ez a hirdetés már lezárult.");
      return;
    }

    const existing = applications.find(
      (a) => a.jobId === job.id && a.candidateId === effectiveProfile.id
    );
    if (existing) {
      setSelectedJobDetail(null);
      setActiveTab("candidate");
      showToast("Erre a pozícióra már jelentkeztél! Itt követheted a státuszát.");
      return;
    }

    const preTest = computeAiPreTest(job);
    const calculatedScore = preTest.score;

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
      appliedAt: "Ma",
      updatedAt: "Épp most",
      aiMatchScore: calculatedScore,
      aiStrengths: [
        `${effectiveProfile.experienceYears} év releváns szakmai tapasztalat (${effectiveProfile.title})`,
        `Kulcskészségek egyezése: ${preTest.matchedSkills.join(", ")}`,
        `Hitelesített munkavállalói profil`,
      ],
      aiMissingSkills: [
        "Specifikus belső vállalati rendszerek ismerete (onboarding során elsajátítható)",
      ],
      aiExperienceFit: `Erős illeszkedés (${calculatedScore}%-os AI egyezés)`,
      timeline: [
        {
          date: new Date().toLocaleString("hu-HU"),
          title: "Beérkezett",
          detail: `Jelentkezés elküldve a(z) ${effectiveProfile.cvFileName} önéletrajzzal.`,
          actor: "Munkavállaló",
        },
      ],
    };

    setApplications((prev) => [newApp, ...prev]);
    setSelectedJobDetail(null);
    setActiveTab("candidate");

    const { data, error } = await supabase
      .from("applications")
      .insert({
        job_id: job.id,
        candidate_id: uid,
        status: "received",
        ai_match_score: newApp.aiMatchScore,
        ai_strengths: newApp.aiStrengths,
        ai_missing_skills: newApp.aiMissingSkills,
        ai_experience_fit: newApp.aiExperienceFit,
        timeline: newApp.timeline,
      })
      .select(APP_SELECT)
      .single();

    if (error || !data) {
      setApplications((prev) => prev.filter((a) => a.id !== tempId));
      showToast(
        error?.code === "23505"
          ? "Erre a pozícióra már jelentkeztél!"
          : `A jelentkezés nem sikerült: ${error?.message ?? "ismeretlen hiba"}`
      );
      return;
    }
    const saved = rowToApp(data);
    setApplications((prev) => prev.map((a) => (a.id === tempId ? saved : a)));

    pushNotification(
      {
        recipientRole: "candidate",
        recipientName: effectiveProfile.name,
        recipientEmail: effectiveProfile.email,
        subject: `✅ Jelentkezés visszaigazolva: ${job.title} (${job.company})`,
        message: `Pályázatod beérkezett a(z) „${job.title}” pozícióra. AI előszűrési pontszám: ${calculatedScore}%.`,
        emailBodyHtml: `Kedves ${effectiveProfile.name}!\n\nA ClearJob rendszer rögzítette a jelentkezésedet a következő pozícióra:\n• Pozíció: ${job.title}\n• Munkáltató: ${job.company}\n• Csatolt CV: ${effectiveProfile.cvFileName}\n• Garantált visszajelzési határidő: ${job.feedbackGuaranteeDays} munkanap\n• AI Előzetes Illeszkedés: ${calculatedScore}%\n\nA vezérlőpultodon valós időben látod, amint a HR megnyitja vagy továbbmozgatja a pályázatodat.\n\nÜdvözlettel,\nClearJob Transzparens Állásportál`,
        type: "new_application",
      },
      [uid]
    );
    pushNotification(
      {
        recipientRole: "employer",
        recipientName: `${job.company} HR`,
        recipientEmail: "",
        subject: `📥 Új jelentkező: ${effectiveProfile.name} – ${job.title}`,
        message: `${effectiveProfile.name} jelentkezett a(z) „${job.title}” pozícióra. AI előszűrési pontszám: ${calculatedScore}%.`,
        emailBodyHtml: `Kedves HR Csapat!\n\nÚj jelentkezés érkezett a ClearJobon:\n• Pozíció: ${job.title}\n• Jelölt: ${effectiveProfile.name} (${effectiveProfile.title})\n• Tapasztalat: ${effectiveProfile.experienceYears} év\n• AI Előzetes Illeszkedés: ${calculatedScore}%\n\nKérjük, a vállalt ${job.feedbackGuaranteeDays} munkanapon belül jelezzen vissza a jelöltnek a Munkáltatói vezérlőpulton.\n\nÜdvözlettel,\nClearJob`,
        type: "new_application",
      },
      [job.employerId]
    );

    showToast(`Sikeres jelentkezés: ${job.title}! (AI Egyezés: ${calculatedScore}%)`);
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
          date: new Date().toLocaleString("hu-HU"),
          title: "Interjúidőpont véglegesítve",
          detail: `Kiválasztott időpont: ${slot}`,
          actor: "Munkavállaló",
        },
      ],
    };
    applyLocalAppPatch(appId, patch);
    void persistApp(appId, patch);

    pushNotification(
      {
        recipientRole: "employer",
        recipientName: `${job?.company ?? "Munkáltató"} HR`,
        recipientEmail: "",
        subject: `📅 Interjúidőpont lefoglalva: ${targetApp.candidateName} (${slot})`,
        message: `${targetApp.candidateName} lefoglalta a következő interjúidőpontot a(z) „${job?.title}” pozícióhoz: ${slot}.`,
        emailBodyHtml: `Kedves HR Csapat!\n\n${targetApp.candidateName} visszaigazolta és lefoglalta az interjúidőpontot a ClearJob naptárban:\n\n• Pozíció: ${job?.title}\n• Időpont: ${slot}\n• Jelölt elérhetősége: ${targetApp.candidateEmail} | ${targetApp.candidatePhone}\n\nKérjük a pontos megjelenést! A ClearJob kölcsönös elszámoltathatósági szabályzata szerint az elmaradt interjú a cég nyilvános megbízhatósági mutatóját csökkenti.`,
        type: "interview",
      },
      [job?.employerId]
    );

    showToast(`Interjúidőpont sikeresen lefoglalva: ${slot}`);
  };

  // Candidate reports Employer No-Show / No Feedback
  const handleCandidateReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportModalApp) return;
    const job = jobs.find((j) => j.id === reportModalApp.jobId);

    const reasonLabel =
      reportReasonType === "no_show"
        ? "Munkavállalói jelentés: A munkáltató nem jelent meg a leegyeztetett interjún."
        : "Munkavállalói jelentés: A munkáltató nem jelzett vissza a vállalt határidőig.";

    const fullReason = reportCustomNote.trim()
      ? `${reasonLabel} Megjegyzés: „${reportCustomNote.trim()}”`
      : reasonLabel;

    const patch: Partial<ApplicationItem> = {
      status: "no_show",
      noShowReportedBy: "candidate",
      noShowReason: fullReason,
      timeline: [
        ...reportModalApp.timeline,
        {
          date: new Date().toLocaleString("hu-HU"),
          title: "Interjú elmaradt / Megjegyzéssel lezárva",
          detail: `${fullReason} (A munkáltató megbízhatósági mutatója automatikusan csökkentve.)`,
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
        recipientName: `${job?.company ?? "Munkáltató"} Vezetőség & HR`,
        recipientEmail: "",
        subject: `⚠️ Transzparencia Bejelentés: Elmaradt interjú / visszajelzés (${job?.company})`,
        message: `${reportModalApp.candidateName} jelezte: „${fullReason}”. A(z) ${job?.company} nyilvános megbízhatósági rátája 12%-kal csökkent.`,
        emailBodyHtml: `ClearJob Transzparencia Értesítés\n\nBejelentő munkavállaló: ${reportModalApp.candidateName}\nÉrintett hirdetés: ${job?.title} (${job?.company})\nBejelentés oka: ${fullReason}\n\nA ClearJob kölcsönös elszámoltathatósági elve alapján az eset rögzítésre került a jelentkezés történetében, és a vállalat nyilvános Megbízhatósági rátája az állásbörzén automatikusan frissült.`,
        type: "no_show",
      },
      [job?.employerId]
    );

    setReportModalApp(null);
    setReportCustomNote("");
    showToast(
      "Bejelentés rögzítve! A cég megbízhatósági mutatója frissült és értesítést küldtünk."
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
        "Köszönjük a jelentkezésedet és a befektetett időt! A szakmai elbírálás során most olyan jelölttel léptünk tovább, akinek több éves közvetlen iparági tapasztalata van a meghirdetett technológiai környezetben."
      );
      return;
    }
    if (newStatus === app.status) return;

    const job = jobs.find((j) => j.id === app.jobId);
    const statusMeta = STATUS_CONFIG[newStatus];

    const patch: Partial<ApplicationItem> = {
      status: newStatus,
      ...(newStatus === "rejected" ? { hrRejectionReason: mandatoryReason } : {}),
      timeline: [
        ...app.timeline,
        {
          date: new Date().toLocaleString("hu-HU"),
          title: statusMeta.label,
          detail:
            newStatus === "rejected" && mandatoryReason
              ? `HR indoklás: „${mandatoryReason}”`
              : `A HR módosította a pályázat státuszát: ${statusMeta.label}.`,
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
        subject: `🔔 Státuszváltozás: ${job?.title} → ${statusMeta.label}`,
        message: `Pályázatod új státusza a(z) „${job?.title}” pozíciónál: ${statusMeta.label}.`,
        emailBodyHtml: `Kedves ${app.candidateName}!\n\nA(z) ${job?.company} HR csapata frissítette a(z) „${job?.title}” pozícióra beadott jelentkezésed státuszát:\n\n• Új státusz: ${statusMeta.label}\n• Leírás: ${statusMeta.description}${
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

    showToast(`${app.candidateName} státusza frissült: ${statusMeta.shortLabel}`);
  };

  // HR marks Candidate as No-Show
  const handleEmployerMarkCandidateNoShow = (app: ApplicationItem) => {
    const job = jobs.find((j) => j.id === app.jobId);
    const warningText = `⚠️ Nem jelzett vissza és nem jelent meg az interjún (${
      job?.company ?? "HR"
    } – ${new Date().toLocaleDateString("hu-HU")})`;

    const patch: Partial<ApplicationItem> = {
      status: "no_show",
      noShowReportedBy: "employer",
      noShowReason:
        "HR jegyzőkönyv: A pályázó előzetes jelzés nélkül nem jelent meg a lefoglalt interjún.",
      candidateInternalWarning: warningText,
      timeline: [
        ...app.timeline,
        {
          date: new Date().toLocaleString("hu-HU"),
          title: "Interjú elmaradt / Megjegyzéssel lezárva",
          detail: "A HR rögzítette: a pályázó előzetes jelzés nélkül nem jelent meg az interjún.",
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
        subject: `⚠️ Rögzített hiányzás: Elmaradt interjú (${job?.title})`,
        message: `A(z) ${job?.company} HR rögzítette, hogy előzetes jelzés nélkül nem jelentél meg az interjún.`,
        emailBodyHtml: `Kedves ${app.candidateName}!\n\nA(z) ${job?.company} HR csapata jelezte, hogy a lefoglalt interjúidőpontban előzetes lemondás nélkül nem jelentél meg.\n\nA ClearJob kölcsönös elszámoltathatósági szabályzata alapján a pályázatod „Interjú elmaradt / Megjegyzéssel lezárva” státuszt kapott, és a profilodhoz belső figyelmeztető megjegyzés került: „Nem jelzett vissza és nem jelent meg az interjún”.`,
        type: "no_show",
      },
      [app.candidateId]
    );

    showToast(`HR „Nem jelent meg” jelzés rögzítve ${app.candidateName} profilján.`);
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
        if (error) showToast(`Hirdetés lezárása sikertelen: ${error.message}`);
      });

    affectedApps.forEach((a) => {
      const patch: Partial<ApplicationItem> = {
        status: "position_filled",
        timeline: [
          ...a.timeline,
          {
            date: new Date().toLocaleString("hu-HU"),
            title: "Pozíció betöltve / Lezárult",
            detail:
              "A munkáltató betöltötte a pozíciót, így minden függőben lévő jelentkező azonnali értesítést kapott.",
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
          subject: `ℹ️ Pozíció betöltve / Lezárult: ${job.title} (${job.company})`,
          message: `A(z) „${job.title}” pozíció betöltésre került, a kiválasztási folyamat lezárult.`,
          emailBodyHtml: `Kedves ${a.candidateName}!\n\nKöszönjük, hogy pályáztál a(z) ${job.company} „${job.title}” pozíciójára!\n\nA ClearJob azonnali visszajelzési garanciájának megfelelően tájékoztatunk, hogy a pozíciót egy másik jelölttel betöltöttük, így a kiválasztási folyamat lezárult.\n\nKöszönjük a befektetett idődet, és sok sikert kívánunk a további kereséshez!\n\nÜdvözlettel,\n${job.company} HR Csapat & ClearJob`,
          type: "position_filled",
        },
        [a.candidateId]
      )
    );

    showToast(
      `„${job.title}” lezárva! ${affectedApps.length} függőben lévő jelentkező státusza „Pozíció betöltve” állapotra frissült.`
    );
  };

  // Close / reopen a job
  const handleToggleJobClosed = async (job: JobPosting) => {
    const next = !job.isClosed;
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, isClosed: next } : j)));
    const { error } = await supabase.from("jobs").update({ is_closed: next }).eq("id", job.id);
    if (error) {
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, isClosed: !next } : j)));
      showToast(`Mentési hiba: ${error.message}`);
      return;
    }
    showToast(next ? `Hirdetés lezárva: ${job.title}` : `Hirdetés újranyitva: ${job.title}`);
  };

  // Delete a job
  const handleDeleteJob = async (job: JobPosting) => {
    if (!window.confirm(`Biztosan törlöd a(z) „${job.title}” hirdetést? A jelentkezések is törlődnek.`))
      return;
    const prevJobs = jobs;
    setJobs((prev) => prev.filter((j) => j.id !== job.id));
    setApplications((prev) => prev.filter((a) => a.jobId !== job.id));
    const { error } = await supabase.from("jobs").delete().eq("id", job.id);
    if (error) {
      setJobs(prevJobs);
      showToast(`Törlés sikertelen: ${error.message}`);
      return;
    }
    showToast(`Hirdetés törölve: ${job.title}`);
  };

  // CV upload (profile)
  const handleCvUpload = async (file: File) => {
    if (!uid) return;
    showToast("Önéletrajz feltöltése folyamatban...");
    const path = await uploadCv(uid, file);
    if (!path) {
      showToast("Az önéletrajz feltöltése nem sikerült.");
      return;
    }
    skipProfileSaveRef.current = true;
    setCandidateProfile((prev) => ({ ...prev, cvFileName: cvNameFromPath(path) }));
    showToast(`Új önéletrajz feltöltve: ${file.name}`);
  };

  // Create or Edit Job Posting with simulated payment
  const handleSaveJobPosting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || userRole !== "employer") {
      showToast("Hirdetés feladásához jelentkezz be munkáltatói fiókkal!");
      return;
    }
    const reqArray = jobForm.requirementsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingJob) {
      const patch: Partial<JobPosting> = {
        title: jobForm.title,
        company: jobForm.company,
        location: jobForm.location,
        workMode: jobForm.workMode,
        experienceLevel: jobForm.experienceLevel,
        salaryRange: jobForm.salaryRange,
        salaryMin: jobForm.salaryMin,
        salaryMax: jobForm.salaryMax,
        description: jobForm.description,
        requirements: reqArray,
        packageTier: jobForm.packageTier,
      };
      const before = editingJob;
      setJobs((prev) => prev.map((j) => (j.id === before.id ? { ...j, ...patch } : j)));
      setJobModalOpen(false);
      setEditingJob(null);
      const { error } = await supabase.from("jobs").update(jobToRow(patch)).eq("id", before.id);
      if (error) {
        setJobs((prev) => prev.map((j) => (j.id === before.id ? before : j)));
        showToast(`Mentési hiba: ${error.message}`);
        return;
      }
      showToast(`Hirdetés frissítve: ${jobForm.title}`);
    } else {
      const company = jobForm.company || employerAccount.company;
      const newJob: Partial<JobPosting> = {
        title: jobForm.title || "Új pozíció",
        company,
        companyLogoText: company.slice(0, 2).toUpperCase(),
        location: jobForm.location,
        workMode: jobForm.workMode,
        experienceLevel: jobForm.experienceLevel,
        salaryRange: jobForm.salaryRange,
        salaryMin: jobForm.salaryMin,
        salaryMax: jobForm.salaryMax,
        feedbackGuaranteeDays: employerAccount.feedbackGuaranteeDays || 3,
        isClosed: false,
        description:
          jobForm.description ||
          "Transzparens kiválasztási folyamattal és garantált visszajelzéssel keresünk új csapattagot.",
        requirements: reqArray,
        benefits: [
          "100% transzparens, garantált visszajelzésű kiválasztás",
          "Rugalmas hibrid / távmunka",
          "Modern eszközpark és éves képzési keret",
        ],
        availableSlots: [3, 5, 7].map((d) => {
          const dt = new Date();
          dt.setDate(dt.getDate() + d);
          return `${dt.toLocaleDateString("hu-HU", { year: "numeric", month: "short", day: "numeric", weekday: "long" })} 10:00 – 10:45`;
        }),
        packageTier: jobForm.packageTier,
      };
      const { data, error } = await supabase
        .from("jobs")
        .insert({ ...jobToRow(newJob), employer_id: uid })
        .select(JOB_SELECT)
        .single();
      if (error || !data) {
        showToast(`A hirdetés mentése nem sikerült: ${error?.message ?? "ismeretlen hiba"}`);
        return;
      }
      const saved = rowToJob(data);
      setJobs((prev) => [saved, ...prev]);
      setSelectedEmployerJobId(saved.id);
      setJobModalOpen(false);
      setEditingJob(null);
      showToast(`Hirdetés közzétéve (${jobForm.packageTier})!`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6F4] text-[#1C352D]">
      {/* Toast Notification Banner */}
      {toastBanner && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md rounded-2xl bg-[#1C352D] px-5 py-3.5 text-sm font-medium text-white shadow-2xl border border-[#4A7C6F] flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="h-5 w-5 text-[#D1E2DC] shrink-0" />
          <span>{toastBanner}</span>
        </div>
      )}

      {/* ── TOP HEADER ── */}
      <header className="sticky top-0 z-40 bg-[#1C352D] text-white shadow-md border-b border-[#4A7C6F]/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            {/* Brand Logo */}
            <button
              type="button"
              onClick={() => setActiveTab("jobs")}
              className="flex items-center gap-3 text-left group cursor-pointer"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#4A7C6F] text-white font-display font-extrabold text-lg shadow-inner group-hover:bg-[#D1E2DC] group-hover:text-[#1C352D] transition">
                CJ
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-xl font-extrabold tracking-tight text-white">
                    ClearJob
                  </span>
                  <span className="rounded-full bg-[#D1E2DC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1C352D]">
                    100% Transzparens ATS
                  </span>
                </div>
                <p className="text-[11px] text-[#D1E2DC]/80 hidden sm:block">
                  Kölcsönös elszámoltathatóság · Valós idejű CV-követés · AI HR Asszisztens
                </p>
              </div>
            </button>

            {/* Primary Navigation */}
            <nav className="flex flex-wrap items-center gap-1 rounded-xl bg-white/10 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("jobs")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  activeTab === "jobs"
                    ? "bg-[#D1E2DC] text-[#1C352D] shadow-sm"
                    : "text-white/85 hover:bg-white/10"
                }`}
              >
                <Briefcase className="h-4 w-4" />
                <span>Állásbörze ({jobs.filter((j) => !j.isClosed).length})</span>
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
                    ? "bg-[#D1E2DC] text-[#1C352D] shadow-sm"
                    : "text-white/85 hover:bg-white/10"
                }`}
              >
                <User className="h-4 w-4" />
                <span>Munkavállalói Pult ({myApplications.length})</span>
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
                    ? "bg-[#D1E2DC] text-[#1C352D] shadow-sm"
                    : "text-white/85 hover:bg-white/10"
                }`}
              >
                <Building2 className="h-4 w-4" />
                <span>Munkáltatói / HR ATS</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("pricing")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  activeTab === "pricing"
                    ? "bg-[#D1E2DC] text-[#1C352D] shadow-sm"
                    : "text-white/85 hover:bg-white/10"
                }`}
              >
                <Award className="h-4 w-4" />
                <span>Munkáltatóknak & Árak</span>
              </button>
            </nav>

            {/* Right controls: Demo Switcher + Login/Register + Notifications Bell */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Explicit Auth / Account Button */}
              {userRole === "guest" ? (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setAuthModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#D1E2DC] hover:bg-white px-3.5 py-2 text-xs font-extrabold text-[#1C352D] shadow transition cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Belépés / Regisztráció</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab(userRole)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-semibold text-[#D1E2DC] transition cursor-pointer border border-white/15"
                  title="Saját vezérlőpult"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {userRole === "candidate"
                      ? candidateProfile.name.split(" ")[0]
                      : employerAccount.company.split(" ")[0]}
                  </span>
                </button>
              )}

              {/* Notification Bell */}
              <button
                type="button"
                onClick={() => {
                  setNotifDrawerOpen((v) => !v);
                  markAllNotificationsRead();
                }}
                className="relative flex items-center gap-1.5 rounded-xl bg-[#4A7C6F]/40 hover:bg-[#4A7C6F] px-3 py-2 text-xs font-semibold text-white transition cursor-pointer border border-[#D1E2DC]/30"
                title="Küldött értesítések naplója és E-mail szimuláció"
              >
                <Bell className="h-4 w-4 text-[#D1E2DC]" />
                {unreadCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#15803D] px-1.5 text-[11px] font-bold text-white shadow">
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
          <div className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-2xl border-l border-[#DCE7E2]">
            <div className="flex items-center justify-between bg-[#1C352D] px-6 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <Bell className="h-5 w-5 text-[#D1E2DC]" />
                <div>
                  <h3 className="font-display text-base font-bold">
                    Küldött értesítések naplója ({notifications.length})
                  </h3>
                  <p className="text-xs text-[#D1E2DC]/80">
                    Alkalmazáson belüli értesítések + Szimulált e-mail előnézet
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNotifDrawerOpen(false)}
                className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F3F6F4]">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl bg-white p-4 shadow-xs border border-[#DCE7E2] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        n.type === "no_show"
                          ? "bg-[#BE123C]/12 text-[#BE123C]"
                          : n.type === "interview"
                          ? "bg-[#15803D]/12 text-[#15803D]"
                          : n.type === "position_filled"
                          ? "bg-[#64748B]/15 text-[#64748B]"
                          : "bg-[#D1E2DC] text-[#1C352D]"
                      }`}
                    >
                      {n.recipientRole === "candidate"
                        ? "👩‍💻 Munkavállalónak"
                        : n.recipientRole === "employer"
                        ? "🏢 Munkáltatónak / HR-nek"
                        : "🔄 Mindkét félnek"}
                    </span>
                    <span className="text-xs text-[#64748B]">{n.createdAt}</span>
                  </div>
                  <h4 className="font-display text-sm font-bold text-[#1C352D]">{n.subject}</h4>
                  <p className="text-xs text-[#1C352D]/80 leading-relaxed">{n.message}</p>
                  <div className="flex items-center justify-between pt-1 border-t border-[#F3F6F4]">
                    <span className="text-[11px] text-[#64748B]">Címzett: {n.recipientEmail}</span>
                    <button
                      type="button"
                      onClick={() => setPreviewEmailNotif(n)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D1E2DC]/70 hover:bg-[#4A7C6F] hover:text-white px-3 py-1.5 text-xs font-semibold text-[#1C352D] transition cursor-pointer"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Szimulált E-mail Előnézet</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── SIMULATED EMAIL PREVIEW MODAL ── */}
      {previewEmailNotif && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl border border-[#DCE7E2]">
            <div className="flex items-center justify-between bg-[#1C352D] px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-[#D1E2DC]" />
                <span className="font-display font-bold text-sm">
                  Kimenő E-mail Értesítő Szimuláció (SMTP Napló)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewEmailNotif(null)}
                className="rounded-lg bg-white/10 p-1 hover:bg-white/20 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="rounded-xl bg-[#F3F6F4] p-3.5 text-xs space-y-1.5 border border-[#DCE7E2]">
                <div>
                  <strong className="text-[#4A7C6F]">Feladó:</strong> ClearJob Transzparens
                  Értesítő &lt;ertesites@clearjob.hu&gt;
                </div>
                <div>
                  <strong className="text-[#4A7C6F]">Címzett:</strong>{" "}
                  {previewEmailNotif.recipientName} &lt;{previewEmailNotif.recipientEmail}&gt;
                </div>
                <div>
                  <strong className="text-[#4A7C6F]">Tárgy:</strong> {previewEmailNotif.subject}
                </div>
              </div>
              <div className="rounded-2xl border border-[#DCE7E2] bg-white p-5 text-sm leading-relaxed whitespace-pre-line text-[#1C352D]">
                {previewEmailNotif.emailBodyHtml}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setPreviewEmailNotif(null)}
                  className="rounded-xl bg-[#1C352D] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#4A7C6F] cursor-pointer"
                >
                  Bezárás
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
          <section className="bg-gradient-to-b from-[#1C352D] to-[#244339] text-white py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-[#4A7C6F]/30">
            <div className="mx-auto max-w-7xl">
              <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-8 space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#D1E2DC]/15 border border-[#D1E2DC]/35 px-3.5 py-1.5 text-xs font-semibold text-[#D1E2DC]">
                    <ShieldCheck className="h-4 w-4 text-[#D1E2DC]" />
                    <span>100% Transzparens Állásportál & Kölcsönös Elszámoltathatóság</span>
                  </div>
                  <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                    Nincs több válasz nélküli jelentkezés —{" "}
                    <span className="text-[#D1E2DC]">
                      kövesd valós időben, hol tart az önéletrajzod.
                    </span>
                  </h1>
                  <p className="text-base sm:text-lg text-[#D1E2DC]/90 max-w-2xl leading-relaxed">
                    A ClearJobon minden álláshirdetés mellett nyilvános a munkáltató{" "}
                    <strong className="text-white">átlagos válaszadási ideje</strong>, a{" "}
                    <strong className="text-white">megbízhatósági rátája</strong> és a{" "}
                    <strong className="text-white">saját AI illeszkedési előteszted</strong>.
                  </p>
                </div>

                {/* Live Transparency Metrics Card */}
                <div className="lg:col-span-4 rounded-2xl bg-white/10 backdrop-blur-md p-5 border border-[#D1E2DC]/25 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#D1E2DC]">
                      Élő Fiók & Platform Státusz
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("register");
                        setAuthModalOpen(true);
                      }}
                      className="text-[11px] font-bold underline text-[#D1E2DC] hover:text-white cursor-pointer"
                    >
                      + Új fiók regisztrációja
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-black/20 p-3">
                      <div className="text-2xl font-display font-extrabold text-white">100%</div>
                      <div className="text-[11px] text-[#D1E2DC]/80">
                        Kötelező HR indoklás elutasításnál
                      </div>
                    </div>
                    <div className="rounded-xl bg-black/20 p-3">
                      <div className="text-2xl font-display font-extrabold text-[#D1E2DC]">
                        1,6 nap
                      </div>
                      <div className="text-[11px] text-[#D1E2DC]/80">
                        Átlagos első HR visszajelzési idő
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1 text-[#D1E2DC]">
                    <span>Bejelentkezve mint:</span>
                    <span className="font-bold text-white">
                      {userRole === "candidate"
                        ? `👩‍💻 ${candidateProfile.name}`
                        : userRole === "employer"
                        ? `🏢 ${employerAccount.company}`
                        : "🔒 Vendég (Nincs belépve)"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Search & Filter Bar */}
              <div className="mt-8 rounded-2xl bg-white p-4 sm:p-5 text-[#1C352D] shadow-xl border border-[#DCE7E2]">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
                  <div className="lg:col-span-4 relative">
                    <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[#4A7C6F]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Munkakör, készség (pl. React, Figma) vagy cég..."
                      className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] pl-10 pr-4 py-2.5 text-sm text-[#1C352D] placeholder:text-[#64748B] focus:border-[#4A7C6F] focus:outline-none"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <select
                      value={locationFilter}
                      onChange={(e) => setLocationFilter(e.target.value)}
                      className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3 py-2.5 text-sm text-[#1C352D] focus:border-[#4A7C6F] focus:outline-none"
                    >
                      <option value="Összes">📍 Összes helyszín</option>
                      <option value="Budapest">Budapest</option>
                      <option value="Távmunka">Távmunka</option>
                      <option value="Győr">Győr</option>
                      <option value="Debrecen">Debrecen</option>
                    </select>
                  </div>

                  <div className="lg:col-span-2">
                    <select
                      value={workModeFilter}
                      onChange={(e) => setWorkModeFilter(e.target.value)}
                      className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3 py-2.5 text-sm text-[#1C352D] focus:border-[#4A7C6F] focus:outline-none"
                    >
                      <option value="Összes">🏠 Munkavégzés módja</option>
                      <option value="Távmunka">Távmunka</option>
                      <option value="Hibrid">Hibrid</option>
                      <option value="Irodai">Irodai</option>
                    </select>
                  </div>

                  <div className="lg:col-span-2">
                    <select
                      value={experienceFilter}
                      onChange={(e) => setExperienceFilter(e.target.value)}
                      className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3 py-2.5 text-sm text-[#1C352D] focus:border-[#4A7C6F] focus:outline-none"
                    >
                      <option value="Összes">🎓 Tapasztalati szint</option>
                      <option value="Junior">Junior</option>
                      <option value="Medior">Medior</option>
                      <option value="Senior">Senior</option>
                    </select>
                  </div>

                  <div className="lg:col-span-2">
                    <select
                      value={minSalaryFilter}
                      onChange={(e) => setMinSalaryFilter(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3 py-2.5 text-sm text-[#1C352D] focus:border-[#4A7C6F] focus:outline-none"
                    >
                      <option value={0}>💰 Összes bérsáv</option>
                      <option value={800000}>Bruttó 800 000 Ft+</option>
                      <option value={1000000}>Bruttó 1 000 000 Ft+</option>
                      <option value={1200000}>Bruttó 1 200 000 Ft+</option>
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
                <h2 className="font-display text-2xl font-extrabold text-[#1C352D]">
                  Nyitott, garantált visszajelzésű pozíciók ({filteredJobs.length})
                </h2>
                <p className="text-sm text-[#64748B]">
                  Kattints bármelyik hirdetésre az AI Önéletrajz-Előteszthez és az 1-kattintásos
                  jelentkezéshez.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#4A7C6F] font-semibold bg-[#D1E2DC]/60 px-3.5 py-2 rounded-xl">
                <Sparkles className="h-4 w-4" />
                <span>
                  Minden hirdetésen látod az előzetes AI illeszkedési pontszámodat még jelentkezés
                  előtt!
                </span>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {filteredJobs.length === 0 && (
                <div className="md:col-span-2 rounded-2xl bg-white p-8 text-center text-sm text-[#64748B] border border-[#DCE7E2]">
                  {jobsLoading
                    ? "Álláshirdetések betöltése..."
                    : jobs.length === 0
                    ? "Jelenleg nincs elérhető álláshirdetés. Nézz vissza hamarosan!"
                    : "Nincs a szűrési feltételeknek megfelelő hirdetés."}
                </div>
              )}
              {filteredJobs.map((job) => {
                const myApp = applications.find(
                  (a) => a.jobId === job.id && a.candidateId === candidateProfile.id
                );
                const isHighReliability = job.reliabilityRate >= 90;
                const aiPreTest = computeAiPreTest(job);

                return (
                  <article
                    key={job.id}
                    onClick={() => setSelectedJobDetail(job)}
                    className={`group relative rounded-2xl bg-white p-6 shadow-xs border transition hover:shadow-lg cursor-pointer flex flex-col justify-between ${
                      job.isClosed
                        ? "border-[#64748B]/30 opacity-75"
                        : "border-[#DCE7E2] hover:border-[#4A7C6F]"
                    }`}
                  >
                    <div>
                      {/* Top row: Company avatar + Status / AI Pre-Test Badge */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#1C352D] text-[#D1E2DC] font-display font-bold text-base">
                            {job.companyLogoText}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold uppercase tracking-wider text-[#4A7C6F]">
                                {job.company}
                              </span>
                              {isHighReliability && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#15803D]/10 px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                                  ✓ Hitelesített Transzparens Cég
                                </span>
                              )}
                              <span className="text-xs text-[#64748B]">· {job.postedAt}</span>
                            </div>
                            <h3 className="font-display text-lg font-extrabold text-[#1C352D] group-hover:text-[#4A7C6F] transition">
                              {job.title}
                            </h3>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1.5">
                          {job.isClosed ? (
                            <span className="rounded-full bg-[#64748B]/15 px-3 py-1 text-xs font-bold text-[#64748B]">
                              Pozíció betöltve / Lezárult
                            </span>
                          ) : myApp ? (
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold border ${
                                STATUS_CONFIG[myApp.status].bgClass
                              } ${STATUS_CONFIG[myApp.status].textClass} ${
                                STATUS_CONFIG[myApp.status].borderClass
                              }`}
                            >
                              Jelentkeztél: {STATUS_CONFIG[myApp.status].shortLabel}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#D1E2DC] border border-[#4A7C6F]/40 px-3 py-1 text-xs font-extrabold text-[#1C352D]">
                              <Sparkles className="h-3.5 w-3.5 text-[#4A7C6F]" />
                              <span>AI Előteszt: {aiPreTest.score}% egyezés</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Tags: Location, Mode, Level, Salary */}
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F3F6F4] px-2.5 py-1 text-xs font-medium text-[#1C352D]">
                          <MapPin className="h-3.5 w-3.5 text-[#4A7C6F]" />
                          {job.location}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F3F6F4] px-2.5 py-1 text-xs font-medium text-[#1C352D]">
                          {job.workMode}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F3F6F4] px-2.5 py-1 text-xs font-medium text-[#1C352D]">
                          {job.experienceLevel} szint
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#D1E2DC]/70 px-3 py-1 text-xs font-bold text-[#1C352D]">
                          {job.salaryRange}
                        </span>
                      </div>

                      <p className="mt-3 text-xs sm:text-sm text-[#1C352D]/75 line-clamp-2 leading-relaxed">
                        {job.description}
                      </p>
                    </div>

                    {/* Company Reliability & Response Time Meter */}
                    <div className="mt-5 pt-4 border-t border-[#F3F6F4] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                            isHighReliability
                              ? "bg-[#15803D]/12 text-[#15803D]"
                              : "bg-[#BE123C]/12 text-[#BE123C]"
                          }`}
                          title="Munkavállalói visszajelzések és megtartott interjúk alapján számított hitelesített mutató"
                        >
                          {isHighReliability ? (
                            <ShieldCheck className="h-4 w-4" />
                          ) : (
                            <AlertTriangle className="h-4 w-4" />
                          )}
                          <span>Megbízhatósági ráta: {job.reliabilityRate}%</span>
                          {job.reliabilityIncidents > 0 && (
                            <span className="underline">
                              ({job.reliabilityIncidents} jelzett elmaradt interjú)
                            </span>
                          )}
                        </span>

                        <span className="inline-flex items-center gap-1 rounded-xl bg-[#F3F6F4] px-2.5 py-1.5 text-xs font-semibold text-[#1C352D]">
                          <Clock className="h-3.5 w-3.5 text-[#4A7C6F]" />
                          <span>Átl. válasz: {job.avgResponseTime}</span>
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1C352D] group-hover:text-[#4A7C6F]">
                        <span>AI Előteszt & Jelentkezés</span>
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
            <div className="rounded-3xl bg-white p-6 sm:p-10 shadow-xs border border-[#DCE7E2] space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="rounded-full bg-[#D1E2DC] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#1C352D]">
                    Miért váltanak a jelöltek és a cégek a ClearJobra?
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C352D] mt-2">
                    Hagyományos állásportálok vs. ClearJob Transzparens ATS
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("pricing")}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1C352D] hover:bg-[#4A7C6F] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer"
                >
                  <span>Munkáltatói csomagok és árak megtekintése</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b-2 border-[#DCE7E2] text-[#1C352D]">
                      <th className="py-3.5 px-4 font-display font-extrabold">Szempont</th>
                      <th className="py-3.5 px-4 font-display font-bold text-[#64748B]">
                        Hagyományos állásportálok
                      </th>
                      <th className="py-3.5 px-4 font-display font-extrabold text-[#1C352D] bg-[#D1E2DC]/40 rounded-t-xl">
                        ✦ ClearJob.hu (Transzparens ATS & AI)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F6F4]">
                    <tr>
                      <td className="py-3.5 px-4 font-bold">Mi történik a jelentkezés után?</td>
                      <td className="py-3.5 px-4 text-[#64748B]">
                        „Fekete lyuk” — a pályázók 72%-a soha nem kap választ
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#15803D] bg-[#D1E2DC]/20">
                        ✓ Valós idejű, 5 lépcsős folyamatkövető + vállalt válaszidő
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-bold">Elutasítás módja</td>
                      <td className="py-3.5 px-4 text-[#64748B]">
                        Teljes csend (ghosting) vagy üres sablonüzenet hónapok múlva
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#15803D] bg-[#D1E2DC]/20">
                        ✓ Kötelező, építő szakmai HR indoklás és azonnali értesítés
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-bold">
                        Elmaradt interjúk (No-show) kezelése
                      </td>
                      <td className="py-3.5 px-4 text-[#64748B]">
                        Nincs következménye sem a munkáltatóra, sem a pályázóra nézve
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#15803D] bg-[#D1E2DC]/20">
                        ✓ Kétoldalú „Nem jelent meg” jegyzőkönyv & Nyilvános Megbízhatósági ráta (%)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-bold">HR előszűrés & ATS rendszer</td>
                      <td className="py-3.5 px-4 text-[#64748B]">
                        Ömlesztett e-mailek vagy drága, külön előfizetéses ATS szoftver
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#15803D] bg-[#D1E2DC]/20">
                        ✓ Beépített Vizuális Kanban ATS + 0–100% AI Egyezési Pontszám
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-bold">Hirdetési díj munkáltatóknak</td>
                      <td className="py-3.5 px-4 text-[#64748B]">
                        150 000 – 350 000 Ft / álláshirdetés (ATS nélkül)
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-[#1C352D] bg-[#D1E2DC]/40 rounded-b-xl">
                        ✓ 29 900 Ft-tól (teljes Kanban ATS és AI előszűréssel együtt!)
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
          <div className="rounded-3xl bg-[#1C352D] p-6 sm:p-8 text-white shadow-lg flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full bg-[#D1E2DC] px-3 py-0.5 text-xs font-bold text-[#1C352D]">
                  Munkavállalói Vezérlőpult
                </span>
                <span className="rounded-full bg-[#15803D] px-3 py-0.5 text-xs font-bold text-white">
                  {candidateProfile.reliabilityBadge}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
                Üdv, {candidateProfile.name}!
              </h1>
              <p className="text-xs sm:text-sm text-[#D1E2DC]/85">
                {candidateProfile.title} · Feltöltött CV:{" "}
                <strong className="text-white">{candidateProfile.cvFileName}</strong>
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
              <div className="flex items-center gap-2 rounded-2xl bg-white/10 p-1.5">
                <button
                  type="button"
                  onClick={() => setCandidateSubTab("applications")}
                  className={`rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
                    candidateSubTab === "applications"
                      ? "bg-[#D1E2DC] text-[#1C352D] shadow"
                      : "text-white hover:bg-white/10"
                  }`}
                >
                  📊 Jelentkezéseim követése ({myApplications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCandidateSubTab("profile")}
                  className={`rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
                    candidateSubTab === "profile"
                      ? "bg-[#D1E2DC] text-[#1C352D] shadow"
                      : "text-white hover:bg-white/10"
                  }`}
                >
                  👤 Profilom & Önéletrajz
                </button>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-[#BE123C] px-3.5 py-2.5 text-xs font-bold text-white transition cursor-pointer"
                title="Kijelentkezés a fiókból"
              >
                <LogOut className="h-4 w-4" />
                <span>Kilépés</span>
              </button>
            </div>
          </div>

          {/* SUB-TAB 1: JELENTKEZÉSEIM KÖVETÉSE */}
          {candidateSubTab === "applications" && (
            <div className="mt-8 space-y-6">
              {myApplications.length === 0 ? (
                <div className="rounded-3xl bg-white p-10 text-center border border-[#DCE7E2] space-y-3">
                  <Briefcase className="h-10 w-10 text-[#4A7C6F] mx-auto" />
                  <h3 className="font-display text-xl font-extrabold text-[#1C352D]">
                    Még nincs beadott jelentkezésed ezzel a profillal
                  </h3>
                  <p className="text-xs sm:text-sm text-[#64748B] max-w-md mx-auto">
                    Nyisd meg a publikus állásbörzét, nézd meg az előzetes AI illeszkedési
                    pontszámodat, és jelentkezz 1 kattintással!
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("jobs")}
                    className="rounded-xl bg-[#1C352D] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#4A7C6F] cursor-pointer"
                  >
                    Irany az Állásbörze →
                  </button>
                </div>
              ) : (
                myApplications.map((app) => {
                  const job = jobs.find((j) => j.id === app.jobId);
                  const statusMeta = STATUS_CONFIG[app.status];
                  const currentStep = statusMeta.stepOrder;

                  const steps = [
                    { num: 1, title: "Beérkezett" },
                    { num: 2, title: "AI és HR előszűrés" },
                    { num: 3, title: "Elbírálás alatt" },
                    { num: 4, title: "Visszaigazolva – Időpontegyeztetés" },
                    {
                      num: 5,
                      title:
                        app.status === "rejected"
                          ? "Elutasítva (Indoklással)"
                          : app.status === "position_filled"
                          ? "Pozíció betöltve / Lezárult"
                          : app.status === "no_show"
                          ? "Interjú elmaradt / Megjegyzéssel lezárva"
                          : "Végső döntés / Ajánlat",
                    },
                  ];

                  return (
                    <div
                      key={app.id}
                      className="rounded-3xl bg-white p-6 sm:p-8 shadow-xs border border-[#DCE7E2] space-y-6"
                    >
                      {/* Header row */}
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F3F6F4] pb-5">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#4A7C6F]">
                              {job?.company}
                            </span>
                            <span className="text-xs text-[#64748B]">
                              · Jelentkezés ideje: {app.appliedAt}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#D1E2DC] px-2.5 py-0.5 text-xs font-bold text-[#1C352D]">
                              <Sparkles className="h-3 w-3 text-[#4A7C6F]" />
                              AI Egyezés: {app.aiMatchScore}%
                            </span>
                          </div>
                          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C352D] mt-1">
                            {job?.title}
                          </h3>
                          <p className="text-xs text-[#64748B] mt-0.5">
                            {job?.location} · {job?.workMode} · {job?.salaryRange}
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
                          <span className="text-[11px] text-[#64748B]">
                            Utolsó frissítés: {app.updatedAt}
                          </span>
                        </div>
                      </div>

                      {/* Visual Step-by-Step Progress Bar */}
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#4A7C6F] mb-3">
                          Valós idejű kiválasztási folyamatjelző
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-5">
                          {steps.map((s) => {
                            const isCompleted =
                              s.num < currentStep ||
                              (s.num === 5 &&
                                ["rejected", "position_filled", "no_show"].includes(app.status));
                            const isCurrent = s.num === currentStep;

                            let boxStyle = "bg-[#F3F6F4] border-[#DCE7E2] text-[#64748B]";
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
                                boxStyle = "bg-[#64748B] border-[#64748B] text-white shadow-md";
                              } else {
                                boxStyle = "bg-[#1C352D] border-[#1C352D] text-white shadow-md";
                              }
                            } else if (isCompleted) {
                              boxStyle = "bg-[#D1E2DC] border-[#4A7C6F]/40 text-[#1C352D]";
                            }

                            return (
                              <div
                                key={s.num}
                                className={`rounded-2xl border p-3 transition flex flex-col justify-between ${boxStyle}`}
                              >
                                <div className="flex items-center justify-between text-[11px] font-bold opacity-80">
                                  <span>{s.num}. LÉPÉS</span>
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
                        <div className="rounded-2xl bg-[#F3F6F4] p-5 border border-[#DCE7E2] space-y-4">
                          {app.status === "confirmed" && (
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                <div className="flex items-center gap-2 text-sm font-bold text-[#15803D]">
                                  <Calendar className="h-4 w-4" />
                                  <span>
                                    Beépített Interjú Időpontegyeztető Naptár ({job.company})
                                  </span>
                                </div>
                                {app.selectedInterviewSlot && (
                                  <span className="rounded-full bg-[#15803D] px-3 py-1 text-xs font-bold text-white">
                                    ✓ Lefoglalt időpontod: {app.selectedInterviewSlot}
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
                                          : "bg-white border-[#DCE7E2] text-[#1C352D] hover:border-[#4A7C6F]"
                                      }`}
                                    >
                                      <div>{slot}</div>
                                      <div className="text-[10px] opacity-80 mt-0.5">
                                        {isSelected ? "Kiválasztva" : "Kattints a foglaláshoz"}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Candidate Accountability Action: Report Employer No-Show / No Feedback */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#DCE7E2]">
                            <div className="text-xs text-[#1C352D]/80">
                              <strong>Kölcsönös elszámoltathatóság:</strong> A munkáltató nem
                              jelent meg a leegyeztetett interjún, vagy lejárt az ígért
                              visszajelzési határidő?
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
                              <span>Probléma / Nem jelentek meg az interjún</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Mandatory HR Feedback Box if Rejected */}
                      {app.status === "rejected" && app.hrRejectionReason && (
                        <div className="rounded-2xl bg-[#BE123C]/8 border border-[#BE123C]/30 p-4 space-y-1.5">
                          <div className="text-xs font-bold uppercase tracking-wider text-[#BE123C]">
                            Kötelező szakmai HR indoklás és visszajelzés
                          </div>
                          <p className="text-sm text-[#1C352D] leading-relaxed">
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
                              Transzparencia Jegyzőkönyv – Interjú elmaradt / Megjegyzéssel lezárva
                            </span>
                          </div>
                          <p className="text-sm font-medium text-[#1C352D]">{app.noShowReason}</p>
                        </div>
                      )}

                      {/* Chronological Audit Timeline */}
                      <details className="group rounded-2xl bg-[#F3F6F4] p-4 border border-[#DCE7E2]">
                        <summary className="flex items-center justify-between text-xs font-bold text-[#1C352D] cursor-pointer">
                          <span>
                            🕒 Teljes, módosíthatatlan státusznapló megtekintése (
                            {app.timeline.length} esemény)
                          </span>
                          <span className="text-[#4A7C6F] group-open:rotate-90 transition">→</span>
                        </summary>
                        <div className="mt-4 space-y-3 border-l-2 border-[#4A7C6F] pl-4">
                          {app.timeline.map((item, i) => (
                            <div key={i} className="text-xs space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-[#1C352D]">{item.title}</span>
                                <span className="rounded-md bg-[#D1E2DC] px-2 py-0.5 text-[10px] font-bold text-[#1C352D]">
                                  {item.actor}
                                </span>
                                <span className="text-[#64748B]">{item.date}</span>
                              </div>
                              <p className="text-[#1C352D]/80">{item.detail}</p>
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
              <div className="lg:col-span-8 rounded-3xl bg-white p-6 sm:p-8 shadow-xs border border-[#DCE7E2] space-y-6">
                <div className="flex items-center justify-between border-b border-[#F3F6F4] pb-4">
                  <div>
                    <h2 className="font-display text-xl font-extrabold text-[#1C352D]">
                      Szerkeszthető Önéletrajz-adatlap & Készségek
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Ezekkel az adatokkal történik az 1-kattintásos jelentkezés és az AI
                      előszűrés.
                    </p>
                  </div>
                  <span className="rounded-xl bg-[#D1E2DC] px-3 py-1.5 text-xs font-bold text-[#1C352D]">
                    Automatikus mentés aktív
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#1C352D] mb-1">
                      Teljes név
                    </label>
                    <input
                      type="text"
                      value={candidateProfile.name}
                      onChange={(e) =>
                        setCandidateProfile({ ...candidateProfile, name: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1C352D] mb-1">
                      Szakmai megnevezés / Pozíció
                    </label>
                    <input
                      type="text"
                      value={candidateProfile.title}
                      onChange={(e) =>
                        setCandidateProfile({ ...candidateProfile, title: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1C352D] mb-1">
                      Tapasztalat (év)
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
                      className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1C352D] mb-1">
                      Transzparens bérigény (Bruttó)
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
                      className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1C352D] mb-1">
                    Szakmai bemutatkozás (AI kulcsszó-elemzéshez)
                  </label>
                  <textarea
                    rows={3}
                    value={candidateProfile.bio}
                    onChange={(e) =>
                      setCandidateProfile({ ...candidateProfile, bio: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] p-3.5 text-sm"
                  />
                </div>

                {/* Skills tag editor */}
                <div>
                  <label className="block text-xs font-bold text-[#1C352D] mb-2">
                    Készség-címkék (Az AI Egyezési Pontszám alapja)
                  </label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {candidateProfile.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#D1E2DC] px-3 py-1.5 text-xs font-bold text-[#1C352D]"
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
                          className="text-[#1C352D]/60 hover:text-[#BE123C] cursor-pointer"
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
                      placeholder="Új készség hozzáadása (pl. Node.js, Agile)..."
                      className="flex-1 rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2 text-sm"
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
                        showToast("Készség hozzáadva a profilodhoz!");
                      }}
                      className="rounded-xl bg-[#1C352D] px-4 py-2 text-xs font-bold text-white hover:bg-[#4A7C6F] cursor-pointer"
                    >
                      + Hozzáadás
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: CV File Upload & Experience History */}
              <div className="lg:col-span-4 space-y-6">
                <div className="rounded-3xl bg-white p-6 shadow-xs border border-[#DCE7E2] space-y-4">
                  <h3 className="font-display text-base font-extrabold text-[#1C352D]">
                    Feltöltött Önéletrajz (PDF)
                  </h3>
                  <div className="rounded-2xl bg-[#F3F6F4] p-4 border border-[#DCE7E2] space-y-3">
                    <div className="flex items-center gap-3">
                      <FileText className="h-8 w-8 text-[#4A7C6F] shrink-0" />
                      <div className="overflow-hidden">
                        <div className="text-xs font-bold text-[#1C352D] truncate">
                          {candidateProfile.cvFileName}
                        </div>
                        <div className="text-[11px] text-[#15803D] font-semibold">
                          ✓ AI által feldolgozva és hitelesítve
                        </div>
                      </div>
                    </div>
                    <label className="flex items-center justify-center gap-2 rounded-xl bg-[#D1E2DC] hover:bg-[#4A7C6F] hover:text-white px-3.5 py-2 text-xs font-bold text-[#1C352D] transition cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Új PDF önéletrajz feltöltése</span>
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
                    <div className="text-xs font-bold uppercase tracking-wider text-[#4A7C6F]">
                      Korábbi szakmai tapasztalatok
                    </div>
                    {candidateProfile.experienceHistory.map((exp, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-[#F3F6F4] p-3.5 border border-[#DCE7E2] space-y-1"
                      >
                        <div className="text-xs font-bold text-[#1C352D]">{exp.role}</div>
                        <div className="text-[11px] font-semibold text-[#4A7C6F]">
                          {exp.company} · {exp.period}
                        </div>
                        <p className="text-xs text-[#1C352D]/80">{exp.highlights}</p>
                      </div>
                    ))}
                  </div>
                </div>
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
          <div className="rounded-3xl bg-[#1C352D] p-6 sm:p-7 text-white shadow-lg space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#D1E2DC] px-3 py-0.5 text-xs font-bold text-[#1C352D]">
                    Munkáltatói / HR ATS & AI Asszisztens
                  </span>
                  <span className="rounded-full bg-[#15803D] px-3 py-0.5 text-xs font-bold text-white">
                    {employerAccount.company} ({employerAccount.name}) · 98% Megbízhatósági ráta
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold mt-1.5">
                  Vizuális Jelentkezőkezelő (ATS) & AI Előszűrés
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
                      experienceLevel: "Senior",
                      salaryRange: "Bruttó 1 150 000 – 1 400 000 Ft / hó",
                      salaryMin: 1150000,
                      salaryMax: 1400000,
                      description: "",
                      requirementsText:
                        "React és TypeScript magas szintű ismerete\nDesign System szemlélet\nAgilis csapatmunka",
                      packageTier: "Pro AI ATS (59 900 Ft)",
                    });
                    setJobModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D1E2DC] hover:bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#1C352D] shadow transition cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Új álláshirdetés feladása</span>
                </button>
              </div>
            </div>

            {/* Active Job Selector + Bulk Actions + View Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/15">
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs font-bold uppercase tracking-wider text-[#D1E2DC]">
                  Kiválasztott hirdetés:
                </label>
                <select
                  value={selectedEmployerJobId}
                  onChange={(e) => setSelectedEmployerJobId(e.target.value)}
                  className="rounded-xl bg-white text-[#1C352D] px-3.5 py-2 text-xs sm:text-sm font-bold shadow"
                >
                  {myJobs.length === 0 && <option value="">Még nincs hirdetésed</option>}
                  {myJobs.map((j) => {
                    const count = applications.filter((a) => a.jobId === j.id).length;
                    return (
                      <option key={j.id} value={j.id}>
                        {j.title} ({j.company}) — {count} jelentkező{" "}
                        {j.isClosed ? "[LEZÁRVA]" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Smart AI Ranking Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    setSortByAiScore((v) => !v);
                    showToast(
                      !sortByAiScore
                        ? "Jelöltek sorba rendezve a legjobb AI illeszkedés (96% → 44%) szerint!"
                        : "Alapértelmezett sorrend visszaállítva."
                    );
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer border ${
                    sortByAiScore
                      ? "bg-[#4A7C6F] text-white border-[#D1E2DC]"
                      : "bg-white/10 text-white border-white/20 hover:bg-white/20"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#D1E2DC]" />
                  <span>Rendezés legjobb AI illeszkedés szerint</span>
                </button>

                {/* Bulk Action: Position Filled */}
                <button
                  type="button"
                  onClick={handleBulkPositionFilled}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] hover:bg-[#15803D]/90 px-3.5 py-2 text-xs font-bold text-white shadow transition cursor-pointer"
                  title="Minden függőben lévő jelentkező státuszát automatikusan Pozíció betöltve / Lezárult állapotra állítja és értesítést küld nekik"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Pozíció betöltve (Tömeges lezárás)</span>
                </button>

                {/* View Mode Tabs */}
                <div className="flex rounded-xl bg-black/25 p-1">
                  <button
                    type="button"
                    onClick={() => setEmployerViewMode("kanban")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      employerViewMode === "kanban"
                        ? "bg-[#D1E2DC] text-[#1C352D]"
                        : "text-white/80"
                    }`}
                  >
                    Kanban Tábla
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmployerViewMode("ai_list")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      employerViewMode === "ai_list"
                        ? "bg-[#D1E2DC] text-[#1C352D]"
                        : "text-white/80"
                    }`}
                  >
                    AI Jelöltlista
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmployerViewMode("jobs_manage")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      employerViewMode === "jobs_manage"
                        ? "bg-[#D1E2DC] text-[#1C352D]"
                        : "text-white/80"
                    }`}
                  >
                    Hirdetések kezelése
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* VIEW 1: KANBAN BOARD (Drag & Drop + 1-click transitions) */}
          {employerViewMode === "kanban" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                <span>
                  💡 <strong>Tipp:</strong> Húzd át a jelölt kártyáját (Drag & Drop) bármelyik
                  oszlopba, vagy használd a kártyán lévő gyors státuszgombokat! Minden változás
                  azonnal frissül a Munkavállalói pultban és e-mail értesítést küld.
                </span>
                <span className="font-bold text-[#1C352D]">
                  Összesen {employerApplications.length} pályázó ennél a hirdetésnél
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 items-start">
                {KANBAN_ORDER.map((statusKey) => {
                  const meta = STATUS_CONFIG[statusKey];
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
                      className="rounded-2xl bg-white/80 p-3 border border-[#DCE7E2] shadow-2xs min-h-[420px] flex flex-col"
                    >
                      {/* Column Header */}
                      <div className="flex items-center justify-between gap-1.5 pb-2.5 mb-2.5 border-b border-[#F3F6F4]">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: meta.colorHex }}
                          />
                          <h3 className="font-display text-xs font-extrabold text-[#1C352D]">
                            {meta.shortLabel}
                          </h3>
                        </div>
                        <span className="rounded-full bg-[#F3F6F4] px-2 py-0.5 text-[11px] font-bold text-[#1C352D]">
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
                            className="rounded-xl bg-white p-3.5 shadow-xs border border-[#DCE7E2] hover:border-[#4A7C6F] transition space-y-2.5 cursor-grab active:cursor-grabbing"
                          >
                            {/* AI Match Score & Candidate Name */}
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-display text-sm font-extrabold text-[#1C352D]">
                                  {app.candidateName}
                                </div>
                                <div className="text-[11px] text-[#64748B] line-clamp-1">
                                  {app.candidateRole}
                                </div>
                              </div>
                              <span
                                className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                                  app.aiMatchScore >= 85
                                    ? "bg-[#D1E2DC] text-[#1C352D]"
                                    : app.aiMatchScore >= 70
                                    ? "bg-[#B45309]/15 text-[#B45309]"
                                    : "bg-[#64748B]/15 text-[#64748B]"
                                }`}
                                title="AI Egyezési Pontszám"
                              >
                                <Sparkles className="h-3 w-3 text-[#4A7C6F]" />
                                {app.aiMatchScore}%
                              </span>
                            </div>

                            {/* Skills chips */}
                            <div className="flex flex-wrap gap-1">
                              {app.candidateSkills.slice(0, 3).map((sk) => (
                                <span
                                  key={sk}
                                  className="rounded-md bg-[#F3F6F4] px-1.5 py-0.5 text-[10px] font-medium text-[#1C352D]"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>

                            {/* AI Quick Summary Box */}
                            <div className="rounded-lg bg-[#F3F6F4] p-2 text-[11px] text-[#1C352D]/85 space-y-1">
                              <div className="font-bold text-[#4A7C6F] flex items-center gap-1">
                                <Sparkles className="h-3 w-3" />
                                <span>AI Összefoglaló:</span>
                              </div>
                              <div className="line-clamp-2">{app.aiStrengths[0]}</div>
                            </div>

                            {app.selectedInterviewSlot && (
                              <div className="rounded-lg bg-[#15803D]/10 px-2 py-1 text-[10px] font-bold text-[#15803D]">
                                📅 {app.selectedInterviewSlot}
                              </div>
                            )}

                            {app.candidateInternalWarning && (
                              <div className="rounded-lg bg-[#BE123C]/12 px-2 py-1 text-[10px] font-bold text-[#BE123C]">
                                {app.candidateInternalWarning}
                              </div>
                            )}

                            {/* Quick Status Selector + AI Details + HR No-Show button */}
                            <div className="pt-2 border-t border-[#F3F6F4] space-y-1.5">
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
                                className="w-full rounded-lg border border-[#DCE7E2] bg-[#F3F6F4] px-2 py-1 text-[11px] font-bold text-[#1C352D]"
                              >
                                {KANBAN_ORDER.map((st) => (
                                  <option key={st} value={st}>
                                    → {STATUS_CONFIG[st].shortLabel}
                                  </option>
                                ))}
                              </select>

                              <div className="flex items-center justify-between gap-1">
                                <button
                                  type="button"
                                  onClick={() => setSelectedCandidateModal(app)}
                                  className="flex-1 rounded-lg bg-[#D1E2DC]/60 hover:bg-[#D1E2DC] px-2 py-1 text-[10px] font-bold text-[#1C352D] transition cursor-pointer"
                                >
                                  🤖 AI Elemzés & CV
                                </button>
                                {app.status !== "no_show" && (
                                  <button
                                    type="button"
                                    onClick={() => handleEmployerMarkCandidateNoShow(app)}
                                    className="rounded-lg bg-[#BE123C]/12 hover:bg-[#BE123C] text-[#BE123C] hover:text-white px-2 py-1 text-[10px] font-bold transition cursor-pointer"
                                    title="HR jelzés: A jelölt előzetes jelzés nélkül nem jelent meg az interjún"
                                  >
                                    Nem jelent meg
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

          {/* VIEW 2: AI RANKED CANDIDATE LIST */}
          {employerViewMode === "ai_list" && (
            <div className="space-y-4">
              {[...employerApplications]
                .sort((a, b) => b.aiMatchScore - a.aiMatchScore)
                .map((app, index) => (
                  <div
                    key={app.id}
                    className="rounded-2xl bg-white p-6 shadow-xs border border-[#DCE7E2] grid gap-6 lg:grid-cols-12 items-center"
                  >
                    <div className="lg:col-span-4 space-y-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1C352D] text-xs font-bold text-[#D1E2DC]">
                          #{index + 1}
                        </span>
                        <span className="rounded-xl bg-[#D1E2DC] px-3 py-1 text-xs font-extrabold text-[#1C352D]">
                          🤖 AI Egyezés: {app.aiMatchScore}%
                        </span>
                        <span
                          className={`rounded-xl px-2.5 py-1 text-xs font-bold ${
                            STATUS_CONFIG[app.status].bgClass
                          } ${STATUS_CONFIG[app.status].textClass}`}
                        >
                          {STATUS_CONFIG[app.status].shortLabel}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-extrabold text-[#1C352D]">
                        {app.candidateName}
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        {app.candidateRole} · {app.candidateExperienceYears} év tapasztalat ·{" "}
                        {app.candidateLocation}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {app.candidateSkills.map((s) => (
                          <span
                            key={s}
                            className="rounded-lg bg-[#F3F6F4] px-2 py-0.5 text-[11px] font-semibold text-[#1C352D]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-5 rounded-2xl bg-[#F3F6F4] p-4 border border-[#DCE7E2] space-y-2 text-xs">
                      <div className="font-bold text-[#4A7C6F] uppercase tracking-wider">
                        AI Jelölt Összefoglaló ({app.aiExperienceFit})
                      </div>
                      <div>
                        <strong className="text-[#15803D]">✓ Erősségek:</strong>{" "}
                        {app.aiStrengths.join(" · ")}
                      </div>
                      <div>
                        <strong className="text-[#B45309]">△ Hiányzó / Fejlesztendő:</strong>{" "}
                        {app.aiMissingSkills.join(" · ")}
                      </div>
                    </div>

                    <div className="lg:col-span-3 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => handleEmployerStatusChange(app, "confirmed")}
                        className="rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#15803D]/90 cursor-pointer"
                      >
                        ✓ Meghívás interjúra (Időpontegyeztetés)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEmployerStatusChange(app, "rejected")}
                        className="rounded-xl bg-[#BE123C]/12 px-4 py-2 text-xs font-bold text-[#BE123C] hover:bg-[#BE123C] hover:text-white cursor-pointer"
                      >
                        ✕ Elutasítás (Kötelező indoklással)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEmployerMarkCandidateNoShow(app)}
                        className="rounded-xl border border-[#BE123C]/40 px-4 py-2 text-xs font-bold text-[#BE123C] hover:bg-[#BE123C]/10 cursor-pointer"
                      >
                        ⚠️ HR jelzés: Nem jelent meg az interjún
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
                <div className="md:col-span-2 rounded-2xl bg-white p-8 text-center text-sm text-[#64748B] border border-[#DCE7E2]">
                  Még nincs feladott álláshirdetésed. Kattints az „Új álláshirdetés feladása” gombra!
                </div>
              )}
              {myJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-2xl bg-white p-6 shadow-xs border border-[#DCE7E2] flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#D1E2DC] px-3 py-0.5 text-xs font-bold text-[#1C352D]">
                        Csomag: {job.packageTier ?? "Pro AI ATS"}
                      </span>
                      <span
                        className={`text-xs font-bold ${
                          job.isClosed ? "text-[#64748B]" : "text-[#15803D]"
                        }`}
                      >
                        {job.isClosed ? "● Lezárt hirdetés" : "● Aktív hirdetés"}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-extrabold text-[#1C352D] mt-2">
                      {job.title}
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      {job.company} · {job.location} · {job.salaryRange}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F3F6F4]">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingJob(job);
                        setJobForm({
                          title: job.title,
                          company: job.company,
                          location: job.location,
                          workMode: job.workMode,
                          experienceLevel: job.experienceLevel,
                          salaryRange: job.salaryRange,
                          salaryMin: job.salaryMin,
                          salaryMax: job.salaryMax,
                          description: job.description,
                          requirementsText: job.requirements.join("\n"),
                          packageTier: job.packageTier ?? "Pro AI ATS (59 900 Ft)",
                        });
                        setJobModalOpen(true);
                      }}
                      className="rounded-xl bg-[#F3F6F4] hover:bg-[#D1E2DC] px-3.5 py-2 text-xs font-bold text-[#1C352D] cursor-pointer"
                    >
                      ✏️ Szerkesztés
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEmployerJobId(job.id);
                        setEmployerViewMode("kanban");
                      }}
                      className="rounded-xl bg-[#1C352D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#4A7C6F] cursor-pointer"
                    >
                      Jelentkezők kezelése (Kanban) →
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleJobClosed(job)}
                      className="rounded-xl bg-[#F3F6F4] hover:bg-[#D1E2DC] px-3.5 py-2 text-xs font-bold text-[#1C352D] cursor-pointer"
                    >
                      {job.isClosed ? "🔓 Újranyitás" : "🔒 Lezárás"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteJob(job)}
                      className="rounded-xl bg-[#FFE4E6] hover:bg-[#BE123C] hover:text-white px-3.5 py-2 text-xs font-bold text-[#BE123C] cursor-pointer"
                    >
                      🗑️ Törlés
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
            <span className="rounded-full bg-[#D1E2DC] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#1C352D]">
              Átlátható Munkáltatói Csomagok · Rejtett költségek nélkül
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#1C352D]">
              Hirdess ott, ahol a jelöltek{" "}
              <span className="text-[#4A7C6F]">megbíznak a visszajelzésedben</span>.
            </h1>
            <p className="text-sm sm:text-base text-[#64748B]">
              A hagyományos állásportálok 150–350 ezer forintos hirdetési díja helyett a ClearJobon
              a hirdetés mellé ajándékba kapod a teljes vizuális Kanban ATS-t és az AI előszűrőt.
            </p>
          </div>

          {/* 3 Pricing Cards */}
          <div className="grid gap-6 lg:grid-cols-3">
            {[
              {
                tier: "Start Transzparens (29 900 Ft)",
                name: "Start Transzparens",
                price: "29 900 Ft",
                unit: "/ álláshirdetés (30 nap)",
                badge: "KKV-knak ideális",
                featured: false,
                features: [
                  "30 napos kiemelt megjelenés a publikus állásbörzén",
                  "Vizuális Kanban jelentkezőkezelő (ATS) tábla",
                  "Valós idejű státuszkövetés és automatikus e-mail értesítők",
                  "Kötelező HR visszajelzési sablonok és „Pozíció betöltve” tömeges zárás",
                ],
              },
              {
                tier: "Pro AI ATS (59 900 Ft)",
                name: "Pro AI ATS",
                price: "59 900 Ft",
                unit: "/ álláshirdetés (45 nap)",
                badge: "Legnépszerűbb választás",
                featured: true,
                features: [
                  "Minden a Start csomagból + 45 napos megjelenés",
                  "🤖 AI Egyezési Pontszám (0–100%) minden beérkező önéletrajzra",
                  "🤖 AI Jelölt Összefoglaló (erősségek, hiányzó készségek, rangsorolás)",
                  "📅 Beépített interjú-időpontfoglaló naptár és „Nem jelent meg” védelem",
                  "🏅 „Hitelesített Transzparens Munkáltató” jelvény a cégprofilodon",
                ],
              },
              {
                tier: "Enterprise (119 000 Ft)",
                name: "Enterprise Korlátlan",
                price: "119 000 Ft",
                unit: "/ hó (akár 5 aktív hirdetés)",
                badge: "Növekvő csapatoknak",
                featured: false,
                features: [
                  "Akár 5 párhuzamosan futó aktív álláshirdetés",
                  "Korlátlan AI CV-előszűrés és okos jelöltrangsorolás",
                  "Több HR-es / szakmai vezető egyidejű hozzáférése",
                  "Beágyazható „Hitelesített Transzparens Munkáltató” widget a saját karrieroldaladra",
                ],
              },
            ].map((pkg) => (
              <div
                key={pkg.name}
                className={`rounded-3xl p-7 flex flex-col justify-between border transition ${
                  pkg.featured
                    ? "bg-[#1C352D] text-white border-[#1C352D] shadow-2xl scale-[1.02]"
                    : "bg-white text-[#1C352D] border-[#DCE7E2] shadow-xs"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        pkg.featured
                          ? "bg-[#D1E2DC] text-[#1C352D]"
                          : "bg-[#F3F6F4] text-[#4A7C6F]"
                      }`}
                    >
                      {pkg.badge}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-extrabold">{pkg.name}</h3>
                  <div>
                    <span className="font-display text-4xl font-extrabold">{pkg.price}</span>
                    <span
                      className={`text-xs ml-1.5 ${
                        pkg.featured ? "text-[#D1E2DC]" : "text-[#64748B]"
                      }`}
                    >
                      {pkg.unit}
                    </span>
                  </div>

                  <ul className="space-y-2.5 pt-4 border-t border-current/10 text-xs sm:text-sm">
                    {pkg.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 mt-0.5 ${
                            pkg.featured ? "text-[#D1E2DC]" : "text-[#15803D]"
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
                      showToast("Hirdetés feladásához munkáltatói fiók szükséges.");
                      return;
                    }
                    setEditingJob(null);
                    setJobForm((prev) => ({ ...prev, packageTier: pkg.tier }));
                    setJobModalOpen(true);
                  }}
                  className={`mt-8 w-full rounded-2xl py-3.5 text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                    pkg.featured
                      ? "bg-[#D1E2DC] text-[#1C352D] hover:bg-white"
                      : "bg-[#1C352D] text-white hover:bg-[#4A7C6F]"
                  }`}
                >
                  Csomag kiválasztása & Hirdetés feladása →
                </button>
              </div>
            ))}
          </div>

          {/* Certified Transparent Employer Badge Showcase */}
          <div className="rounded-3xl bg-white p-8 shadow-xs border border-[#DCE7E2] grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-3">
              <span className="rounded-full bg-[#15803D]/12 px-3 py-1 text-xs font-bold text-[#15803D]">
                🏅 Ingyenes Employer Branding Eszköz
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C352D]">
                „Hitelesített Transzparens Munkáltató” Tanúsítvány
              </h2>
              <p className="text-sm text-[#1C352D]/80 leading-relaxed">
                Amelyik vállalat a ClearJobon 90% feletti Megbízhatósági rátát tart fenn (időben
                visszajelez a pályázóknak és megjelenik minden egyeztetett interjún), megkapja a
                hivatalos, élőben frissülő <strong>ClearJob Transzparencia Tanúsítványt</strong>,
                amelyet a saját weboldalába és LinkedIn oldalába is beágyazhat.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-gradient-to-br from-[#1C352D] to-[#284B40] p-6 text-white shadow-xl border-2 border-[#D1E2DC]/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="h-7 w-7 text-[#D1E2DC]" />
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-[#D1E2DC]">
                        ClearJob.hu Hitelesített Partner
                      </div>
                      <div className="font-display text-base font-extrabold">
                        {employerAccount.company}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-xl bg-[#15803D] px-3 py-1 text-sm font-extrabold">
                    98%
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/15 text-xs">
                  <div>
                    <span className="text-[#D1E2DC]/75 block text-[10px]">Átlagos válaszidő</span>
                    <strong>1,2 munkanap</strong>
                  </div>
                  <div>
                    <span className="text-[#D1E2DC]/75 block text-[10px]">
                      Visszajelzési garancia
                    </span>
                    <strong>100% (0 elmaradt interjú)</strong>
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

      {/* 1. JOB DETAIL, AI CV PRE-TEST & 1-CLICK APPLICATION MODAL */}
      {selectedJobDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-[#DCE7E2] overflow-hidden my-8">
            <div className="bg-[#1C352D] px-6 py-5 text-white flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#D1E2DC]">
                  <span>{selectedJobDetail.company}</span>
                  <span>·</span>
                  <span>Átlagos válaszidő: {selectedJobDetail.avgResponseTime}</span>
                  <span>·</span>
                  <span>Megbízhatóság: {selectedJobDetail.reliabilityRate}%</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold mt-1">
                  {selectedJobDetail.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJobDetail(null)}
                className="rounded-xl bg-white/10 p-1.5 hover:bg-white/20 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              <div className="flex flex-wrap gap-2">
                <span className="rounded-xl bg-[#D1E2DC] px-3 py-1.5 text-xs font-extrabold text-[#1C352D]">
                  💰 {selectedJobDetail.salaryRange}
                </span>
                <span className="rounded-xl bg-[#F3F6F4] px-3 py-1.5 text-xs font-semibold text-[#1C352D]">
                  📍 {selectedJobDetail.location} ({selectedJobDetail.workMode})
                </span>
                <span className="rounded-xl bg-[#F3F6F4] px-3 py-1.5 text-xs font-semibold text-[#1C352D]">
                  🎓 {selectedJobDetail.experienceLevel} szint
                </span>
              </div>

              {/* AI CV Pre-Test Box before applying */}
              {(() => {
                const pre = computeAiPreTest(selectedJobDetail);
                return (
                  <div className="rounded-2xl bg-[#D1E2DC]/45 border border-[#4A7C6F]/40 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1C352D]">
                        <Sparkles className="h-4 w-4 text-[#4A7C6F]" />
                        <span>
                          AI Önéletrajz-Előteszt ({candidateProfile.name} profilja alapján)
                        </span>
                      </div>
                      <span className="rounded-full bg-[#1C352D] px-3 py-1 text-xs font-extrabold text-[#D1E2DC]">
                        Előzetes AI Egyezés: {pre.score}%
                      </span>
                    </div>
                    <p className="text-xs text-[#1C352D]/85">{pre.tip}</p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-bold text-[#4A7C6F]">
                        Egyező készségeid:
                      </span>
                      {pre.matchedSkills.map((sk) => (
                        <span
                          key={sk}
                          className="rounded-lg bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#15803D] border border-[#15803D]/25"
                        >
                          ✓ {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <p className="text-sm text-[#1C352D]/85 leading-relaxed">
                {selectedJobDetail.description}
              </p>

              <div>
                <h4 className="font-display text-sm font-extrabold text-[#1C352D] mb-2">
                  Elvárások és kulcskészségek:
                </h4>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#1C352D]/80 list-disc pl-5">
                  {selectedJobDetail.requirements.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-display text-sm font-extrabold text-[#1C352D] mb-2">
                  Amit kínálunk:
                </h4>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#1C352D]/80 list-disc pl-5">
                  {selectedJobDetail.benefits.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>

              {/* 1-Click Apply Footer */}
              <div className="rounded-2xl bg-[#F3F6F4] p-4 border border-[#DCE7E2] flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs">
                  {userRole === "candidate" ? (
                    <>
                      <div className="font-bold text-[#1C352D]">
                        1-Kattintásos Jelentkezés mint {candidateProfile.name}
                      </div>
                      <div className="text-[#4A7C6F]">
                        Csatolt CV: {candidateProfile.cvFileName} · Garantált visszajelzés{" "}
                        {selectedJobDetail.feedbackGuaranteeDays} munkanapon belül
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="font-bold text-[#1C352D]">
                        A jelentkezéshez bejelentkezés vagy gyors regisztráció szükséges
                      </div>
                      <div className="text-[#64748B]">
                        Kattints a Jelentkezés gombra a belépéshez vagy új CV feltöltéséhez!
                      </div>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  disabled={selectedJobDetail.isClosed}
                  onClick={() => handleApplyToJob(selectedJobDetail)}
                  className="rounded-xl bg-[#1C352D] hover:bg-[#4A7C6F] disabled:opacity-50 px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-md transition cursor-pointer"
                >
                  {selectedJobDetail.isClosed
                    ? "Pozíció lezárult"
                    : userRole === "candidate"
                    ? "🚀 Jelentkezés beküldése (1 kattintással)"
                    : "🔒 Jelentkezés (Belépés / Regisztráció)"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. FULL AUTHENTICATION & REGISTRATION MODAL (Login / Register + Role + PDF CV Upload) */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-[#DCE7E2] overflow-hidden my-8">
            {/* Modal Header */}
            <div className="bg-[#1C352D] px-6 py-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#D1E2DC]">
                  ClearJob Hitelesítés & Szerepkörök
                </span>
                <h3 className="font-display text-xl font-extrabold">
                  {authMode === "login"
                    ? "Bejelentkezés a fiókodba"
                    : "Új Transzparens Fiók Regisztrációja"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="rounded-xl bg-white/10 p-1.5 hover:bg-white/20 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Mode Switcher: Bejelentkezés vs Regisztráció */}
              <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F3F6F4] p-1.5 border border-[#DCE7E2]">
                <button
                  type="button"
                  onClick={() => setAuthMode("login")}
                  className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                    authMode === "login"
                      ? "bg-[#1C352D] text-white shadow"
                      : "text-[#64748B] hover:text-[#1C352D]"
                  }`}
                >
                  🔑 Bejelentkezés
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode("register")}
                  className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                    authMode === "register"
                      ? "bg-[#1C352D] text-white shadow"
                      : "text-[#64748B] hover:text-[#1C352D]"
                  }`}
                >
                  ✨ Új Regisztráció
                </button>
              </div>

              {/* Role Selector: Munkavállaló vs Munkáltató / HR */}
              <div>
                <label className="block text-xs font-bold text-[#1C352D] mb-2">
                  Válaszd ki a szerepkörödet:
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAuthSelectedRole("candidate")}
                    className={`rounded-2xl border-2 p-3.5 text-left transition cursor-pointer ${
                      authSelectedRole === "candidate"
                        ? "border-[#1C352D] bg-[#D1E2DC]/45 text-[#1C352D]"
                        : "border-[#DCE7E2] bg-white text-[#64748B]"
                    }`}
                  >
                    <div className="font-display text-xs sm:text-sm font-extrabold">
                      👩‍💻 Munkavállaló
                    </div>
                    <div className="text-[11px] mt-0.5 opacity-85">
                      Álláskeresés, CV feltöltés & valós idejű követés
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthSelectedRole("employer")}
                    className={`rounded-2xl border-2 p-3.5 text-left transition cursor-pointer ${
                      authSelectedRole === "employer"
                        ? "border-[#1C352D] bg-[#D1E2DC]/45 text-[#1C352D]"
                        : "border-[#DCE7E2] bg-white text-[#64748B]"
                    }`}
                  >
                    <div className="font-display text-xs sm:text-sm font-extrabold">
                      🏢 Munkáltató / HR
                    </div>
                    <div className="text-[11px] mt-0.5 opacity-85">
                      Hirdetésfeladás, Kanban ATS & AI előszűrés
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
                    <label className="block text-xs font-bold text-[#1C352D] mb-1">
                      E-mail cím
                    </label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder={
                        authSelectedRole === "candidate"
                          ? "kovacs.anna@clearjob-demo.hu"
                          : "hr@greentech-demo.hu"
                      }
                      className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1C352D] mb-1">Jelszó</label>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2.5 text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#1C352D] hover:bg-[#4A7C6F] py-3 text-xs sm:text-sm font-extrabold text-white shadow transition cursor-pointer"
                  >
                    Belépés {authSelectedRole === "candidate" ? "Munkavállalóként" : "HR-ként"} →
                  </button>

                </form>
              )}

              {/* REGISTRATION FORM */}
              {authMode === "register" && (
                <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-[#1C352D] mb-1">
                        Teljes név *
                      </label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder={
                          authSelectedRole === "candidate" ? "Pl. Nagy Eszter" : "Pl. Kiss Péter"
                        }
                        className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1C352D] mb-1">
                        E-mail cím *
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
                        className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1C352D] mb-1">
                      Jelszó (min. 6 karakter) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={4}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2 text-xs"
                    />
                  </div>

                  {authSelectedRole === "candidate" ? (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-bold text-[#1C352D] mb-1">
                            Szakmai pozíció / Munkakör *
                          </label>
                          <input
                            type="text"
                            required
                            value={regTitle}
                            onChange={(e) => setRegTitle(e.target.value)}
                            className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#1C352D] mb-1">
                            Tapasztalat (év) & Bérigény
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="number"
                              min={0}
                              max={40}
                              value={regExpYears}
                              onChange={(e) => setRegExpYears(Number(e.target.value))}
                              className="w-16 rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-2.5 py-2 text-xs"
                            />
                            <input
                              type="text"
                              value={regSalary}
                              onChange={(e) => setRegSalary(e.target.value)}
                              className="flex-1 rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-2.5 py-2 text-xs"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#1C352D] mb-1">
                          Fő készségeid (vesszővel elválasztva – az AI Előteszthez)
                        </label>
                        <input
                          type="text"
                          value={regSkillsText}
                          onChange={(e) => setRegSkillsText(e.target.value)}
                          className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2 text-xs"
                        />
                      </div>

                      {/* PDF CV File Upload in Registration */}
                      <div className="rounded-2xl bg-[#F3F6F4] p-3.5 border border-dashed border-[#4A7C6F] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 text-xs">
                          <FileText className="h-6 w-6 text-[#4A7C6F] shrink-0" />
                          <div>
                            <div className="font-bold text-[#1C352D]">
                              Önéletrajz (PDF): {regCvFileName}
                            </div>
                            <div className="text-[10px] text-[#64748B]">
                              Az AI automatikusan kiolvassa a készségeket
                            </div>
                          </div>
                        </div>
                        <label className="rounded-xl bg-[#D1E2DC] hover:bg-[#4A7C6F] hover:text-white px-3 py-1.5 text-xs font-bold text-[#1C352D] transition cursor-pointer shrink-0">
                          PDF kiválasztása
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
                        <label className="block text-xs font-bold text-[#1C352D] mb-1">
                          Vállalat neve *
                        </label>
                        <input
                          type="text"
                          required
                          value={regCompanyName}
                          onChange={(e) => setRegCompanyName(e.target.value)}
                          placeholder="Pl. FutureSoft Hungary Kft."
                          className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#1C352D] mb-1">
                          Vállalt válaszidő (munkanap)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={14}
                          value={regGuaranteeDays}
                          onChange={(e) => setRegGuaranteeDays(Number(e.target.value))}
                          className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#1C352D] hover:bg-[#4A7C6F] py-3 text-xs sm:text-sm font-extrabold text-white shadow transition cursor-pointer"
                  >
                    ✨ Fiók létrehozása és belépés →
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. CANDIDATE "REPORT EMPLOYER NO-SHOW / NO FEEDBACK" MODAL */}
      {reportModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCandidateReportSubmit}
            className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-[#DCE7E2] space-y-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#BE123C]">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="font-display text-lg font-extrabold">
                  Munkáltatói mulasztás / Elmaradt interjú jelentése
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReportModalApp(null)}
                className="rounded-lg p-1 text-[#64748B] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-[#1C352D]/80 leading-relaxed">
              A ClearJob kölcsönös elszámoltathatósági garanciája alapján a bejelentésed
              jegyzőkönyvként rögzül a jelentkezésnél, értesítést küld a cégnek, és{" "}
              <strong>automatikusan csökkenti a munkáltató nyilvános Megbízhatósági rátáját</strong>{" "}
              az állásbörzén.
            </p>

            <div className="space-y-2.5">
              <label className="flex items-start gap-2.5 rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] p-3.5 text-xs font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="reportType"
                  checked={reportReasonType === "no_show"}
                  onChange={() => setReportReasonType("no_show")}
                  className="mt-0.5"
                />
                <span>
                  A munkáltató képviselője előzetes jelzés nélkül nem jelent meg a leegyeztetett
                  interjún
                </span>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] p-3.5 text-xs font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="reportType"
                  checked={reportReasonType === "no_feedback"}
                  onChange={() => setReportReasonType("no_feedback")}
                  className="mt-0.5"
                />
                <span>A munkáltató nem jelzett vissza a hirdetésben vállalt határidőig</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C352D] mb-1">
                Rövid megjegyzés a jegyzőkönyvhöz (opcionális):
              </label>
              <textarea
                rows={2}
                value={reportCustomNote}
                onChange={(e) => setReportCustomNote(e.target.value)}
                placeholder="Pl. 20 percet vártam a Google Meet szobában, senki nem csatlakozott..."
                className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] p-3 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReportModalApp(null)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-[#64748B] cursor-pointer"
              >
                Mégse
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#BE123C] px-5 py-2.5 text-xs font-bold text-white shadow hover:bg-[#BE123C]/90 cursor-pointer"
              >
                Bejelentés rögzítése & Cégértékelés frissítése
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. HR MANDATORY REJECTION REASON MODAL */}
      {rejectModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-[#DCE7E2] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-[#1C352D]">
                Kötelező szakmai HR indoklás ({rejectModalApp.candidateName})
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalApp(null)}
                className="rounded-lg p-1 text-[#64748B] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-[#64748B]">
              A ClearJobon nincs indoklás nélküli elutasítás. Kérjük, válassz sablont vagy írj
              építő visszajelzést a jelöltnek:
            </p>
            <textarea
              rows={4}
              value={rejectionReasonText}
              onChange={(e) => setRejectionReasonText(e.target.value)}
              className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] p-3.5 text-xs text-[#1C352D]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalApp(null)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-[#64748B] cursor-pointer"
              >
                Mégse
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
                Elutasítás rögzítése & Visszajelzés küldése
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. AI CANDIDATE SUMMARY & PROFILE MODAL (FOR HR) */}
      {selectedCandidateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-[#DCE7E2] space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <span className="rounded-full bg-[#D1E2DC] px-3 py-1 text-xs font-extrabold text-[#1C352D]">
                  🤖 AI Egyezési Pontszám: {selectedCandidateModal.aiMatchScore}%
                </span>
                <h3 className="font-display text-xl font-extrabold text-[#1C352D] mt-2">
                  {selectedCandidateModal.candidateName}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {selectedCandidateModal.candidateRole} ·{" "}
                  {selectedCandidateModal.candidateExperienceYears} év tapasztalat ·{" "}
                  {selectedCandidateModal.candidateEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCandidateModal(null)}
                className="rounded-lg p-1 text-[#64748B] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F3F6F4] p-4 border border-[#DCE7E2] space-y-2.5 text-xs">
              <div className="font-bold text-[#4A7C6F] uppercase tracking-wider">
                AI Jelölt Összefoglaló ({selectedCandidateModal.aiExperienceFit})
              </div>
              <div>
                <strong className="text-[#15803D]">✓ Pontokba szedett erősségek:</strong>
                <ul className="list-disc pl-5 mt-1 space-y-1">
                  {selectedCandidateModal.aiStrengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <strong className="text-[#B45309]">△ Hiányzó készségek:</strong>
                <ul className="list-disc pl-5 mt-1 space-y-1">
                  {selectedCandidateModal.aiMissingSkills.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="text-xs text-[#1C352D]/85 leading-relaxed">
              <strong>Bemutatkozás:</strong> {selectedCandidateModal.candidateBio}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCandidateModal(null)}
                className="rounded-xl bg-[#1C352D] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Bezárás
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. CREATE / EDIT JOB POSTING + PACKAGE & PAYMENT SIMULATION MODAL */}
      {jobModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveJobPosting}
            className="w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-[#DCE7E2] space-y-5 my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-extrabold text-[#1C352D]">
                {editingJob
                  ? "Álláshirdetés szerkesztése"
                  : "Új transzparens álláshirdetés feladása"}
              </h3>
              <button
                type="button"
                onClick={() => setJobModalOpen(false)}
                className="rounded-lg p-1 text-[#64748B] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[#1C352D] mb-1">
                  Pozíció megnevezése *
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.title}
                  onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                  placeholder="Pl. Senior Frontend Fejlesztő"
                  className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1C352D] mb-1">Helyszín *</label>
                <input
                  type="text"
                  required
                  value={jobForm.location}
                  onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                  className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1C352D] mb-1">
                  Nyilvános bérsáv *
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.salaryRange}
                  onChange={(e) => setJobForm({ ...jobForm, salaryRange: e.target.value })}
                  className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1C352D] mb-1">
                  Munkavégzés módja & Szint
                </label>
                <div className="flex gap-2">
                  <select
                    value={jobForm.workMode}
                    onChange={(e) =>
                      setJobForm({
                        ...jobForm,
                        workMode: e.target.value as "Távmunka" | "Hibrid" | "Irodai",
                      })
                    }
                    className="flex-1 rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-2 py-2 text-xs"
                  >
                    <option value="Hibrid">Hibrid</option>
                    <option value="Távmunka">Távmunka</option>
                    <option value="Irodai">Irodai</option>
                  </select>
                  <select
                    value={jobForm.experienceLevel}
                    onChange={(e) =>
                      setJobForm({
                        ...jobForm,
                        experienceLevel: e.target.value as
                          | "Junior"
                          | "Medior"
                          | "Senior"
                          | "Lead",
                      })
                    }
                    className="flex-1 rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-2 py-2 text-xs"
                  >
                    <option value="Junior">Junior</option>
                    <option value="Medior">Medior</option>
                    <option value="Senior">Senior</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C352D] mb-1">
                Pozíció leírása
              </label>
              <textarea
                rows={2}
                value={jobForm.description}
                onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                placeholder="Rövid, átlátható összefoglaló a feladatkörről..."
                className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] p-3 text-xs"
              />
            </div>

            {/* Simulated Package & Payment Selector */}
            <div className="rounded-2xl bg-[#F3F6F4] p-4 border border-[#DCE7E2] space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1C352D]">
                <CreditCard className="h-4 w-4 text-[#4A7C6F]" />
                <span>
                  Hirdetési csomag kiválasztása (Szimulált fizetés és azonnali közzététel)
                </span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {[
                  {
                    name: "Start Transzparens (29 900 Ft)",
                    desc: "30 napos megjelenés + Alap ATS követés",
                  },
                  {
                    name: "Pro AI ATS (59 900 Ft)",
                    desc: "AI Egyezési Pontszám + Kanban + Időpontfoglaló",
                  },
                  {
                    name: "Enterprise (119 000 Ft)",
                    desc: "Kiemelt pozíció + Korlátlan AI rangsorolás",
                  },
                ].map((pkg) => (
                  <button
                    key={pkg.name}
                    type="button"
                    onClick={() => setJobForm({ ...jobForm, packageTier: pkg.name })}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      jobForm.packageTier === pkg.name
                        ? "bg-[#1C352D] border-[#1C352D] text-white shadow"
                        : "bg-white border-[#DCE7E2] text-[#1C352D]"
                    }`}
                  >
                    <div className="text-xs font-bold">{pkg.name}</div>
                    <div className="text-[10px] opacity-80 mt-1">{pkg.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setJobModalOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-[#64748B] cursor-pointer"
              >
                Mégse
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1C352D] hover:bg-[#4A7C6F] px-6 py-2.5 text-xs font-bold text-white shadow cursor-pointer"
              >
                💳 Fizetés és azonnali közzététel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-12 border-t border-[#DCE7E2] bg-white py-6 px-4 text-center text-xs text-[#64748B]">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4">
          <div className="font-display font-bold text-[#1C352D]">
            ClearJob.hu — 100%-ban transzparens állásportál és AI-alapú ATS rendszer
          </div>
          <div className="flex items-center gap-4">
            <span>© ${new Date().getFullYear()} ClearJob.hu</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
