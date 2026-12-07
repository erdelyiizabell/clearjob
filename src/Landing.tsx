import { useState } from "react";
import {
  ShieldCheck,
  Clock,
  Sparkles,
  Bell,
  ArrowRight,
  Check,
  Briefcase,
  BarChart3,
  Users,
  Globe2,
  Lock,
  ChevronDown,
  Star,
  Menu,
  X,
} from "lucide-react";
import { LangSwitcher, useLang } from "./i18n";

type Props = { onEnter: () => void };

const T = {
  en: {
    nav: [
      ["Product", "#product"],
      ["How it works", "#how"],
      ["For employers", "#employers"],
      ["FAQ", "#faq"],
    ],
    signIn: "Sign in",
    getStarted: "Get started",
    badgeNew: "New",
    badge: "AI-powered screening is live",
    h1a: "Hiring, with nothing",
    h1b: "left unanswered.",
    sub: "ClearJob is the transparent job platform and AI-powered ATS that gives every candidate real-time visibility — and every employer a faster, fairer hiring process.",
    ctaCandidate: "Find your next role",
    ctaEmployer: "Start hiring",
    note: "Free for candidates · No credit card required",
    mockNav: ["Dashboard", "Applications", "Saved jobs", "Messages", "Profile"],
    mockTitle: "Your applications",
    mockActive: "4 active",
    mockRows: [
      ["Senior Frontend Engineer", "Northwind · Remote", "Interview"],
      ["Product Designer", "Lumen Labs · Berlin", "In review"],
      ["UX Researcher", "Atlas Health · London", "Received"],
      ["Design Engineer", "Orbit · Amsterdam", "Offer"],
    ],
    stats: [
      ["100%", "Response rate"],
      ["3×", "Faster screening"],
      ["14 days", "Max feedback time"],
      ["GDPR", "Compliant by design"],
    ],
    platformEyebrow: "Platform",
    platformTitle: "Everything you need for transparent hiring",
    platformSub: "One platform that connects candidates and employers with clarity, accountability and intelligence.",
    features: [
      ["Real-time application tracking", "Candidates see every stage — received, reviewed, interview, decision — the moment it happens."],
      ["Guaranteed feedback SLA", "Employers commit to a response deadline. No more ghosting, no more black holes."],
      ["AI-assisted screening", "Smart ranking and summaries help recruiters focus on the best-fit talent, faster."],
      ["Automated notifications", "Every status change triggers a clear, timely email — keeping everyone aligned."],
      ["Hiring analytics", "Measure time-to-hire, response rates and pipeline health from a single dashboard."],
      ["Privacy by design", "GDPR-ready infrastructure with secure CV storage and granular access control."],
    ],
    howEyebrow: "How it works",
    howTitle: "From application to answer, in three steps.",
    steps: [
      ["Create your profile", "Upload your CV once and build a profile that stands out to top employers."],
      ["Apply with confidence", "Every listing shows salary range, process stages and a guaranteed response date."],
      ["Track in real time", "Follow each step of the process and get notified the moment anything changes."],
    ],
    empEyebrow: "For employers",
    empTitle: "Hire faster. Build trust. Stand out.",
    empSub: "A modern ATS that turns transparency into your competitive advantage — attracting better candidates and strengthening your employer brand.",
    empList: [
      "AI-ranked candidate shortlists",
      "Visual hiring pipelines for your whole team",
      "Automated, on-brand candidate communication",
      "Analytics on time-to-hire and response rates",
    ],
    postJob: "Post a job",
    empStats: [
      ["1,240", "Candidates screened"],
      ["4.2 days", "Avg. time to first response"],
      ["+38%", "Offer acceptance rate"],
      ["12", "Countries hiring"],
    ],
    testiTitle: "Loved by both sides of hiring",
    testimonials: [
      ["For the first time, I actually knew where I stood with every application. It completely changed how I job hunt.", "Sarah M.", "Product Designer"],
      ["Our response rate went to 100% and our employer brand has never been stronger. Candidates notice.", "David K.", "Head of Talent, SaaS scale-up"],
      ["The AI screening saves our team hours every week without sacrificing a fair, human process.", "Elena R.", "HR Manager"],
    ],
    faqTitle: "Frequently asked questions",
    faqs: [
      ["Is ClearJob free for candidates?", "Yes. Creating a profile, applying to roles and tracking your applications is completely free, forever."],
      ["How does the feedback guarantee work?", "Every job posting carries a response deadline. Employers are accountable for updating each candidate's status before it expires."],
      ["Can I use ClearJob as our company's ATS?", "Absolutely. ClearJob includes a full applicant tracking system with pipelines, AI screening and automated candidate communication."],
      ["Where is my data stored?", "All data is stored on secure, EU-based infrastructure and handled in line with GDPR."],
    ],
    ctaTitle: "Ready for hiring without the black hole?",
    ctaSub: "Join the candidates and companies building a more transparent job market.",
    ctaPrimary: "Create free account",
    ctaSecondary: "Talk to sales",
    tagline: "The transparent job platform and AI-powered ATS.",
    footer: [
      ["Product", ["Features", "Pricing", "For employers", "Changelog"]],
      ["Company", ["About", "Careers", "Blog", "Contact"]],
      ["Legal", ["Privacy", "Terms", "GDPR", "Cookies"]],
    ],
    rights: "All rights reserved.",
  },
  hu: {
    nav: [
      ["Termék", "#product"],
      ["Hogyan működik", "#how"],
      ["Munkáltatóknak", "#employers"],
      ["GYIK", "#faq"],
    ],
    signIn: "Belépés",
    getStarted: "Kezdjük",
    badgeNew: "Új",
    badge: "Elérhető az AI-alapú előszűrés",
    h1a: "Toborzás, ahol egy",
    h1b: "kérdés sem marad válasz nélkül.",
    sub: "A ClearJob egy transzparens állásportál és AI-alapú ATS: a jelöltek valós időben látják, hol tartanak, a munkáltatók pedig gyorsabban és igazságosabban toboroznak.",
    ctaCandidate: "Találd meg a következő munkád",
    ctaEmployer: "Toborzás indítása",
    note: "Jelölteknek ingyenes · Bankkártya nem szükséges",
    mockNav: ["Irányítópult", "Jelentkezések", "Mentett állások", "Üzenetek", "Profil"],
    mockTitle: "Jelentkezéseid",
    mockActive: "4 aktív",
    mockRows: [
      ["Senior Frontend fejlesztő", "Northwind · Távmunka", "Interjú"],
      ["Termékdizájner", "Lumen Labs · Berlin", "Átnézés alatt"],
      ["UX kutató", "Atlas Health · London", "Beérkezett"],
      ["Design Engineer", "Orbit · Amszterdam", "Ajánlat"],
    ],
    stats: [
      ["100%", "Válaszarány"],
      ["3×", "Gyorsabb szűrés"],
      ["14 nap", "Max. visszajelzési idő"],
      ["GDPR", "Alapból megfelelő"],
    ],
    platformEyebrow: "Platform",
    platformTitle: "Minden, ami az átlátható toborzáshoz kell",
    platformSub: "Egy platform, amely átláthatóan, elszámoltathatóan és intelligensen köti össze a jelölteket és a munkáltatókat.",
    features: [
      ["Valós idejű státuszkövetés", "A jelöltek azonnal látják az összes lépést: beérkezett, átnézve, interjú, döntés."],
      ["Garantált visszajelzési határidő", "A munkáltatók vállalják a válaszadási határidőt. Nincs több ghostolás."],
      ["AI-alapú előszűrés", "Intelligens rangsorolás és összefoglalók, hogy a HR gyorsabban megtalálja a legjobb jelölteket."],
      ["Automatikus értesítések", "Minden státuszváltozásról azonnali, érthető e-mail megy – mindenki képben marad."],
      ["Toborzási analitika", "Mérd a felvételi időt, a válaszarányt és a folyamatok állapotát egyetlen irányítópulton."],
      ["Beépített adatvédelem", "GDPR-kompatibilis infrastruktúra, biztonságos CV-tárolás és részletes jogosultságkezelés."],
    ],
    howEyebrow: "Hogyan működik",
    howTitle: "A jelentkezéstől a válaszig, három lépésben.",
    steps: [
      ["Hozd létre a profilod", "Töltsd fel egyszer az önéletrajzod, és építs olyan profilt, ami kitűnik."],
      ["Jelentkezz magabiztosan", "Minden hirdetésnél látod a fizetési sávot, a lépéseket és a garantált válaszdátumot."],
      ["Kövesd valós időben", "Kövesd a folyamat minden lépését, és azonnal értesítünk, ha bármi változik."],
    ],
    empEyebrow: "Munkáltatóknak",
    empTitle: "Gyorsabb felvétel. Több bizalom. Erősebb márka.",
    empSub: "Modern ATS, amely az átláthatóságot versenyelőnnyé alakítja – jobb jelölteket vonz és erősíti a munkáltatói márkát.",
    empList: [
      "AI által rangsorolt jelöltlisták",
      "Vizuális toborzási folyamatok az egész csapatnak",
      "Automatikus, márkahű jelöltkommunikáció",
      "Analitika a felvételi időről és válaszarányról",
    ],
    postJob: "Hirdetés feladása",
    empStats: [
      ["1 240", "Átvilágított jelölt"],
      ["4,2 nap", "Átlagos idő az első válaszig"],
      ["+38%", "Ajánlatelfogadási arány"],
      ["12", "Ország, ahol toboroznak"],
    ],
    testiTitle: "A toborzás mindkét oldala szereti",
    testimonials: [
      ["Először tudtam pontosan, hol tartok minden jelentkezésemmel. Teljesen megváltoztatta, ahogy állást keresek.", "Sarah M.", "Termékdizájner"],
      ["A válaszarányunk 100%-ra nőtt, a munkáltatói márkánk még sosem volt ilyen erős. A jelöltek ezt észreveszik.", "David K.", "Toborzási vezető, SaaS cég"],
      ["Az AI-szűrés heti több órát spórol a csapatunknak, miközben a folyamat igazságos és emberi marad.", "Elena R.", "HR menedzser"],
    ],
    faqTitle: "Gyakran ismételt kérdések",
    faqs: [
      ["Ingyenes a ClearJob a jelölteknek?", "Igen. A profil létrehozása, a jelentkezés és a követés teljesen és örökre ingyenes."],
      ["Hogyan működik a visszajelzési garancia?", "Minden hirdetéshez tartozik egy válaszadási határidő. A munkáltató felel azért, hogy addig minden jelölt státuszát frissítse."],
      ["Használhatjuk a ClearJob-ot cégünk ATS rendszereként?", "Természetesen. A ClearJob teljes értékű ATS: folyamatok, AI-szűrés és automatikus jelöltkommunikáció."],
      ["Hol tárolják az adataimat?", "Minden adat biztonságos, EU-s szervereken, a GDPR szerint kezelve."],
    ],
    ctaTitle: "Készen állsz a válasz nélküli jelentkezések nélküli toborzásra?",
    ctaSub: "Csatlakozz a jelöltekhez és cégekhez, akik egy átláthatóbb munkaerőpiacot építenek.",
    ctaPrimary: "Ingyenes regisztráció",
    ctaSecondary: "Kapcsolat az értékesítéssel",
    tagline: "Transzparens állásportál és AI-alapú ATS.",
    footer: [
      ["Termék", ["Funkciók", "Árak", "Munkáltatóknak", "Újdonságok"]],
      ["Cég", ["Rólunk", "Karrier", "Blog", "Kapcsolat"]],
      ["Jogi", ["Adatvédelem", "ÁSZF", "GDPR", "Sütik"]],
    ],
    rights: "Minden jog fenntartva.",
  },
} as const;

const featureIcons = [Clock, ShieldCheck, Sparkles, Bell, BarChart3, Lock];
const empStatIcons = [Users, Clock, BarChart3, Globe2];
const mockMeta = [
  ["bg-green-50 text-status-confirmed", 75],
  ["bg-amber-50 text-status-review", 50],
  ["bg-slate-100 text-status-closed", 25],
  ["bg-green-50 text-status-confirmed", 100],
] as const;

function Logo() {
  return (
    <div className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sage-dark text-white">
        <Briefcase size={16} />
      </span>
      ClearJob
    </div>
  );
}

export default function Landing({ onEnter }: Props) {
  const { lang } = useLang();
  const t = T[lang];
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileNav, setMobileNav] = useState(false);

  return (
    <div className="min-h-screen bg-white text-sage-dark antialiased">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-sage-border/70 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm text-sage-dark/70 md:flex">
            {t.nav.map(([l, h]) => (
              <a key={h} href={h} className="transition hover:text-sage-dark">
                {l}
              </a>
            ))}
          </nav>
          <div className="hidden items-center gap-4 md:flex">
            <LangSwitcher />
            <button onClick={onEnter} className="text-sm font-medium text-sage-dark/80 hover:text-sage-dark">
              {t.signIn}
            </button>
            <button
              onClick={onEnter}
              className="rounded-lg bg-sage-dark px-4 py-2 text-sm font-semibold text-white transition hover:bg-sage-mid"
            >
              {t.getStarted}
            </button>
          </div>
          <div className="flex items-center gap-3 md:hidden">
            <LangSwitcher />
            <button onClick={() => setMobileNav(!mobileNav)} aria-label="Menu">
              {mobileNav ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {mobileNav && (
          <div className="border-t border-sage-border bg-white px-6 py-4 md:hidden">
            {t.nav.map(([l, h]) => (
              <a key={h} href={h} onClick={() => setMobileNav(false)} className="block py-2 text-sage-dark/80">
                {l}
              </a>
            ))}
            <button onClick={onEnter} className="mt-3 w-full rounded-lg bg-sage-dark py-2.5 font-semibold text-white">
              {t.getStarted}
            </button>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "linear-gradient(#DCE7E2 1px, transparent 1px), linear-gradient(90deg, #DCE7E2 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-6 pt-20 pb-16 text-center md:pt-28">
          <a
            href="#product"
            className="inline-flex items-center gap-2 rounded-full border border-sage-border bg-white px-3 py-1 text-xs font-medium text-sage-dark/80 shadow-sm"
          >
            <span className="rounded-full bg-sage-mint px-2 py-0.5 font-semibold text-sage-dark">{t.badgeNew}</span>
            {t.badge}
            <ArrowRight size={12} />
          </a>
          <h1 className="mx-auto mt-8 max-w-4xl text-5xl font-extrabold leading-[1.05] tracking-tight md:text-7xl">
            {t.h1a}
            <br />
            <span className="bg-gradient-to-r from-sage-mid to-sage-dark bg-clip-text text-transparent">{t.h1b}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-sage-dark/65 md:text-xl">{t.sub}</p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              onClick={onEnter}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-sage-dark px-6 py-3.5 font-semibold text-white shadow-lg shadow-sage-dark/20 transition hover:bg-sage-mid"
            >
              {t.ctaCandidate} <ArrowRight size={18} />
            </button>
            <a
              href="#employers"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-sage-border bg-white px-6 py-3.5 font-semibold transition hover:border-sage-mid"
            >
              {t.ctaEmployer}
            </a>
          </div>
          <p className="mt-4 text-sm text-sage-dark/50">{t.note}</p>

          {/* Product mockup */}
          <div id="product" className="relative mx-auto mt-20 max-w-5xl scroll-mt-24">
            <div className="absolute -inset-x-10 -top-10 -bottom-10 rounded-[2rem] bg-gradient-to-b from-sage-mint/70 to-transparent blur-3xl" />
            <div className="relative overflow-hidden rounded-2xl border border-sage-border bg-white text-left shadow-2xl shadow-sage-dark/10">
              <div className="flex items-center gap-2 border-b border-sage-border bg-sage-bg px-4 py-3">
                <span className="h-3 w-3 rounded-full bg-[#FF5F57]" />
                <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
                <span className="h-3 w-3 rounded-full bg-[#28C840]" />
                <span className="ml-4 rounded-md bg-white px-3 py-1 text-xs text-sage-dark/50">
                  app.clearjob.io/applications
                </span>
              </div>
              <div className="grid md:grid-cols-[220px_1fr]">
                <aside className="hidden border-r border-sage-border p-4 text-sm md:block">
                  {t.mockNav.map((i, idx) => (
                    <div
                      key={i}
                      className={`mb-1 rounded-md px-3 py-2 ${idx === 1 ? "bg-sage-mint font-semibold" : "text-sage-dark/60"}`}
                    >
                      {i}
                    </div>
                  ))}
                </aside>
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold">{t.mockTitle}</h3>
                    <span className="text-xs text-sage-dark/50">{t.mockActive}</span>
                  </div>
                  <div className="mt-4 divide-y divide-sage-border rounded-xl border border-sage-border">
                    {t.mockRows.map(([title, co, status], i) => (
                      <div key={title} className="flex items-center gap-4 p-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sage-bg font-display font-bold">
                          {co[0]}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold">{title}</p>
                          <p className="truncate text-sm text-sage-dark/55">{co}</p>
                        </div>
                        <div className="hidden w-32 sm:block">
                          <div className="h-1.5 rounded-full bg-sage-border">
                            <div className="h-1.5 rounded-full bg-sage-mid" style={{ width: `${mockMeta[i][1]}%` }} />
                          </div>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${mockMeta[i][0]}`}>{status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-sage-border bg-sage-bg">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-6 py-14 text-center md:grid-cols-4">
          {t.stats.map(([v, l]) => (
            <div key={l}>
              <p className="font-display text-3xl font-extrabold md:text-4xl">{v}</p>
              <p className="mt-1 text-sm text-sage-dark/60">{l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-6 py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-sage-mid">{t.platformEyebrow}</p>
          <h2 className="mt-3 text-4xl font-extrabold tracking-tight md:text-5xl">{t.platformTitle}</h2>
          <p className="mt-4 text-lg text-sage-dark/65">{t.platformSub}</p>
        </div>
        <div className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-sage-border bg-sage-border sm:grid-cols-2 lg:grid-cols-3">
          {t.features.map(([title, text], i) => {
            const Icon = featureIcons[i];
            return (
              <div key={title} className="bg-white p-8 transition hover:bg-sage-bg">
                <Icon size={22} className="text-sage-mid" />
                <h3 className="mt-5 font-display text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-sage-dark/65">{text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-16 bg-sage-dark py-28 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-sage-mint">{t.howEyebrow}</p>
            <h2 className="mt-3 text-4xl font-extrabold tracking-tight md:text-5xl">{t.howTitle}</h2>
          </div>
          <div className="mt-16 grid gap-10 md:grid-cols-3">
            {t.steps.map(([title, d], i) => (
              <div key={title} className="border-t border-white/15 pt-6">
                <span className="font-display text-sm font-bold text-sage-mint">0{i + 1}</span>
                <h3 className="mt-3 text-xl font-bold">{title}</h3>
                <p className="mt-2 text-white/65">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Employers */}
      <section id="employers" className="mx-auto grid max-w-7xl scroll-mt-16 items-center gap-16 px-6 py-28 lg:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-sage-mid">{t.empEyebrow}</p>
          <h2 className="mt-3 text-4xl font-extrabold tracking-tight md:text-5xl">{t.empTitle}</h2>
          <p className="mt-5 text-lg text-sage-dark/65">{t.empSub}</p>
          <ul className="mt-8 space-y-4">
            {t.empList.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-sage-mint">
                  <Check size={13} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <button
            onClick={onEnter}
            className="mt-10 inline-flex items-center gap-2 rounded-lg bg-sage-dark px-6 py-3.5 font-semibold text-white transition hover:bg-sage-mid"
          >
            {t.postJob} <ArrowRight size={18} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {t.empStats.map(([v, l], i) => {
            const I = empStatIcons[i];
            return (
              <div key={l} className="rounded-2xl border border-sage-border bg-sage-bg p-6">
                <I size={20} className="text-sage-mid" />
                <p className="mt-6 font-display text-3xl font-extrabold">{v}</p>
                <p className="mt-1 text-sm text-sage-dark/60">{l}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t border-sage-border bg-sage-bg py-28">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="text-center text-4xl font-extrabold tracking-tight md:text-5xl">{t.testiTitle}</h2>
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {t.testimonials.map(([quote, name, role]) => (
              <figure key={name} className="flex flex-col rounded-2xl border border-sage-border bg-white p-8">
                <div className="flex gap-0.5 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={16} fill="currentColor" />
                  ))}
                </div>
                <blockquote className="mt-5 flex-1 leading-relaxed text-sage-dark/80">“{quote}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sage-mint font-bold">
                    {name[0]}
                  </span>
                  <span>
                    <span className="block font-semibold">{name}</span>
                    <span className="block text-sm text-sage-dark/55">{role}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-16 px-6 py-28">
        <h2 className="text-center text-4xl font-extrabold tracking-tight md:text-5xl">{t.faqTitle}</h2>
        <div className="mt-12 divide-y divide-sage-border border-y border-sage-border">
          {t.faqs.map(([q, a], i) => (
            <div key={q}>
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="flex w-full items-center justify-between gap-4 py-5 text-left font-semibold"
              >
                {q}
                <ChevronDown size={18} className={`shrink-0 transition ${openFaq === i ? "rotate-180" : ""}`} />
              </button>
              {openFaq === i && <p className="pb-5 text-sage-dark/65">{a}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-28">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-sage-dark px-8 py-20 text-center text-white">
          <div className="absolute -top-24 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-sage-mid/40 blur-3xl" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-4xl font-extrabold tracking-tight md:text-5xl">{t.ctaTitle}</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-white/70">{t.ctaSub}</p>
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                onClick={onEnter}
                className="rounded-lg bg-white px-6 py-3.5 font-semibold text-sage-dark transition hover:bg-sage-mint"
              >
                {t.ctaPrimary}
              </button>
              <button
                onClick={onEnter}
                className="rounded-lg border border-white/25 px-6 py-3.5 font-semibold transition hover:bg-white/10"
              >
                {t.ctaSecondary}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-sage-border">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-5">
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-sage-dark/60">{t.tagline}</p>
            <LangSwitcher className="mt-6" />
          </div>
          {t.footer.map(([h, items]) => (
            <div key={h}>
              <p className="text-sm font-semibold">{h}</p>
              <ul className="mt-4 space-y-2 text-sm text-sage-dark/60">
                {items.map((i) => (
                  <li key={i}>
                    <a href="#" className="hover:text-sage-dark">
                      {i}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-sage-border py-6 text-center text-sm text-sage-dark/50">
          © {new Date().getFullYear()} ClearJob. {t.rights}
        </div>
      </footer>
    </div>
  );
}
