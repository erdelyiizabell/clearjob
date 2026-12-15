import { useState } from "react";
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  HeartHandshake,
  Mail,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import ClearJobLogo from "./components/ClearJobLogo";
import { LangSwitcher, useLang } from "./i18n";
import type { EnterIntent } from "./types/models";

type Props = { onEnter: (intent: EnterIntent) => void };

const T = {
  en: {
    nav: [
      ["Why ClearJob", "#why"],
      ["How it works", "#how"],
      ["For companies & Pricing", "#employers"],
      ["FAQ", "#faq"],
    ],
    signIn: "Sign in",
    getStarted: "Get started",
    eyebrow: "100% transparent hiring",
    heroTitle: "Hiring where people actually see who you are — and always write back.",
    heroSub:
      "No algorithm silently tossing out your CV over missing keywords. You answer concrete role questions up front, share who you really are instead of generic cover letters, and hear back from real people.",
    heroCta: "Explore open roles",
    heroLink: "I'm hiring",
    heroTrust: "Free for candidates, always · Zero keyword rejection · EU & GDPR",
    previewLabel: "See how it feels",
    previewToggle: {
      candidate: "As a candidate",
      employer: "As an employer",
    },
    previewCandidate: {
      badge: "Live application tracking",
      title: "Every step stays visible",
      steps: [
        {
          title: "Concrete criteria matched",
          detail: "Clear practical questions up front — zero keyword CV filtering.",
          state: "done" as const,
        },
        {
          title: "A real person reviews your profile",
          detail: "Your CV, honest motivation, and leadership & communication work-style.",
          state: "active" as const,
        },
        {
          title: "1-click interview scheduling",
          detail: "Built-in calendar with two-way commitment against missed interviews.",
          state: "next" as const,
        },
        {
          title: "Guaranteed, reasoned feedback",
          detail: "Instant email updates at every step — never weeks of silence.",
          state: "next" as const,
        },
      ],
      note: "If a mandatory requirement doesn't fit, we tell you politely before you submit — saving your time and energy.",
    },
    previewEmployer: {
      badge: "Pre-qualified candidate snapshot",
      title: "Talk with people who truly fit",
      steps: [
        {
          title: "All mandatory criteria met",
          detail: "Non-matching submissions receive a polite upfront notice automatically.",
          state: "done" as const,
        },
        {
          title: "Honest motivation & work-style profile",
          detail: "See what energizes them and how they communicate — not copied cover letters.",
          state: "active" as const,
        },
        {
          title: "Fast, calm next step",
          detail: "Invite to interview with 1 click or close with respectful reasoned feedback in your Kanban board.",
          state: "next" as const,
        },
      ],
      note: "No flooded inboxes of irrelevant CVs, and every applicant leaves with respect.",
    },
    whyTitle: "Why job hunting feels broken — and what we changed",
    whyOldTitle: "The old way",
    whyOld: [
      "Keyword algorithms filter out 3 out of 4 applicants before a human ever reads their CV.",
      "Weeks of complete silence after you spent an evening polishing an application.",
      "Writing fake, tailored cover letters for every single company just to sound like a template.",
      "Missed interviews and unkept promises with zero accountability on either side.",
    ],
    whyNewTitle: "On ClearJob",
    whyNew: [
      "Clear, role-specific concrete questions up front — zero hidden keyword traps.",
      "Committed HR reply window and mandatory constructive feedback whenever a role closes.",
      "One honest profile: your CV, what motivates you, and an authentic work-style snapshot.",
      "Two-way reliability accountability and a built-in calendar so both sides show up.",
    ],
    pillarsTitle: "Everything you actually need — nothing noisy.",
    pillars: [
      {
        title: "Concrete criteria, zero keyword games",
        body: "Employers pick simple, practical requirements (years of experience, languages, driving license, or up to 3 custom questions). No black-box AI scoring.",
      },
      {
        title: "Know the real person, not a template cover letter",
        body: "Candidates aren't boxed into a single job title at sign-up. They share what genuinely energizes and drains them plus a disguised leadership & communication check.",
      },
      {
        title: "Live tracking & instant email at every step",
        body: "No refreshing your inbox in the dark. Every status change, interview invite, or respectful rejection arrives immediately by email and appears live on your board.",
      },
      {
        title: "Two-way accountability & built-in calendar",
        body: "Companies publish their feedback deadline and reliability score; both parties book and honor interview times without ghosting.",
      },
    ],
    howTitle: "How ClearJob works in three calm steps",
    howToggle: {
      candidate: "For job seekers",
      employer: "For employers",
    },
    howCandidate: [
      [
        "01",
        "Create one honest profile",
        "Sign up in under a minute without locking yourself into one job title. Upload your CV, describe what kind of work energizes you, and complete our quick 12-situation work-style check.",
      ],
      [
        "02",
        "See expectations before applying",
        "Every posting shows the concrete must-have criteria, optional salary range, and committed reply window. If something doesn't line up, you find out right away — and can adjust if you want.",
      ],
      [
        "03",
        "Follow every step live",
        "Watch your application move from screening to personal review, pick an interview slot with 1 click, and receive instant email updates whenever HR responds.",
      ],
    ],
    howEmployer: [
      [
        "01",
        "Publish clear expectations in minutes",
        "Click only the basic criteria that actually matter (experience, languages, license, clean record) and add up to 3 custom questions — salary range is optional.",
      ],
      [
        "02",
        "Receive only pre-qualified candidates",
        "Anyone who doesn't meet a dealbreaker gets a polite, immediate explanation upfront. Your team reviews real people — their answers, CV, honest motivation, and work-style.",
      ],
      [
        "03",
        "Move fast in a calm Kanban board",
        "Invite candidates to book an interview slot from your calendar, bulk-close filled roles with one click, and earn a high public reliability score.",
      ],
    ],
    empTitle: "Transparent hiring packages for teams that value their candidates' time",
    empSub:
      "Job seekers always use ClearJob 100% free. Employers pay a clear, simple fee per posting — with the full Kanban ATS, upfront screening, interview booking, and automatic emails included.",
    freeNote: "Always 100% free for candidates",
    packages: [
      {
        tier: "Start Transzparens (29 900 Ft)",
        name: "Start Transparent",
        price: "29 900 Ft",
        unit: "/ job posting · 30 days",
        badge: "Ideal for SMEs",
        featured: false,
        features: [
          "30 days featured visibility on the job board",
          "Visual Kanban applicant board (ATS)",
          "Real-time status tracking & instant emails",
          "Reasoned feedback templates & bulk close",
        ],
      },
      {
        tier: "Pro Transparent ATS (59 900 Ft)",
        name: "Pro Transparent ATS",
        price: "59 900 Ft",
        unit: "/ job posting · 45 days",
        badge: "Most popular",
        featured: true,
        features: [
          "Everything in Start + 45 days visibility",
          "Custom concrete dealbreaker & text questions",
          "Pre-submission filtering with instant polite notice",
          "Built-in interview calendar & no-show protection",
        ],
      },
      {
        tier: "Enterprise (119 000 Ft)",
        name: "Enterprise Unlimited",
        price: "119 000 Ft",
        unit: "/ month · up to 5 active roles",
        badge: "For growing HR teams",
        featured: false,
        features: [
          "Up to 5 concurrent active job postings",
          "Unlimited custom screening workflows",
          "Shared access for HR & hiring managers",
          "Verified Transparent Employer reliability badge",
        ],
      },
    ],
    empCta: "Choose package & post a job",
    faqTitle: "Questions people usually ask",
    faqs: [
      [
        "Is ClearJob really free for job seekers?",
        "Yes, completely and always. Creating your profile, completing the work-style check, applying, and tracking every update live costs nothing.",
      ],
      [
        "Why don't you use AI keyword CV scoring?",
        "Keyword filters routinely discard qualified people simply because they phrased a skill differently or had a non-linear career path. Clear, role-specific concrete questions are far fairer for both sides.",
      ],
      [
        "Why don't you ask for a fixed job title at sign-up or per-company cover letters?",
        "People aren't one single label — you might be exploring a new direction. Instead of rehearsed cover letters tailored to each ad, you share your general motivation, what gives you energy, and your authentic communication & leadership style.",
      ],
      [
        "Can our HR team run the whole hiring process here?",
        "Yes. Upfront screening, visual Kanban stages, candidate CV & personality insights, 1-click interview slot booking, and instant email notifications are all built in.",
      ],
      [
        "Where is my data stored?",
        "Everything runs on secure EU servers and is handled strictly in line with GDPR — your CV is shared only for roles you actively apply to.",
      ],
    ],
    ctaTitle: "Ready for hiring built on clarity instead of guesswork?",
    ctaSub: "Free for candidates, always. Set up your profile or post a role in minutes.",
    ctaCandidate: "Sign up as a candidate",
    ctaEmployer: "Sign up as an employer",
    tagline: "Honest hiring built on real answers.",
  },
  hu: {
    nav: [
      ["Miért ClearJob", "#why"],
      ["Hogyan működik", "#how"],
      ["Cégeknek & Árak", "#employers"],
      ["GYIK", "#faq"],
    ],
    signIn: "Belépés",
    getStarted: "Kezdjük",
    eyebrow: "100%-ban transzparens állásportál",
    heroTitle: "Álláskeresés, ahol végre embert látnak mögötted — és választ is kapsz.",
    heroSub:
      "Nem dobja ki az önéletrajzodat egy algoritmus hiányzó kulcsszavak miatt. Előre látod a konkrét feltételeket, kamu motivációs levelek helyett pedig megmutathatod, ki vagy valójában.",
    heroCta: "Állások böngészése",
    heroLink: "Munkáltatóként hirdetek",
    heroTrust: "Jelölteknek örökre ingyenes · Nulla kulcsszavas kiszórás · EU & GDPR",
    previewLabel: "Nézd meg működés közben",
    previewToggle: {
      candidate: "Álláskeresőként",
      employer: "Munkáltatóként",
    },
    previewCandidate: {
      badge: "Élő jelentkezés-követés",
      title: "Minden lépés végig látható",
      steps: [
        {
          title: "Konkrét feltételek teljesültek",
          detail: "Egyértelmű gyakorlati kérdések előre — nulla kulcsszavas CV-szűrés.",
          state: "done" as const,
        },
        {
          title: "Valódi ember nézi meg a profilod",
          detail: "Az önéletrajzod, őszinte motivációd és vezetői-kommunikációs stílusod alapján.",
          state: "active" as const,
        },
        {
          title: "1 kattintásos interjú-időpontfoglalás",
          detail: "Beépített naptár, kölcsönös elköteleződéssel az eltűnések ellen.",
          state: "next" as const,
        },
        {
          title: "Garantált, indokolt visszajelzés",
          detail: "Azonnali e-mail értesítés minden mozdulatról — nincs hetekig tartó csend.",
          state: "next" as const,
        },
      ],
      note: "Ha egy kötelező feltétel nem találkozik, már beadás előtt udvarias jelzést kapsz — így nem vesztegeted az idődet.",
    },
    previewEmployer: {
      badge: "Előszűrt jelölti áttekintő",
      title: "Csak azokkal beszélsz, akik tényleg passzolnak",
      steps: [
        {
          title: "Minden alapfeltétel teljesült",
          detail: "Aki nem tudja vállalni valamelyik kizáró feltételt, beküldés előtt udvarias választ kap.",
          state: "done" as const,
        },
        {
          title: "Őszinte motiváció & munkastílus-profil",
          detail: "Látod, mi ad neki lendületet és hogyan kommunikál — sablonos motivációs levél helyett.",
          state: "active" as const,
        },
        {
          title: "Gyors, nyugodt következő lépés",
          detail: "1 kattintásos interjúmeghívó vagy tiszteletteljes, indokolt lezárás a Kanban táblán.",
          state: "next" as const,
        },
      ],
      note: "Nincs több száz irreleváns CV-vel teli postafiók, és minden jelentkező korrekt visszajelzést kap.",
    },
    whyTitle: "Miért fárasztó ma az álláskeresés — és mit csinálunk másképp",
    whyOldTitle: "A megszokott út",
    whyOld: [
      "Kulcsszószűrők a jelentkezők nagy részét kidobják még azelőtt, hogy ember látná a CV-jüket.",
      "Hetekig tartó teljes némaság azután is, hogy órákat töltöttél egy pályázat összeállításával.",
      "Cégenként átírt, mesterkélt motivációs levelek, amikben mindenki ugyanazt írja le.",
      "Eltűnő felek, lemondás nélkül elmaradt interjúk és nulla elszámoltathatóság.",
    ],
    whyNewTitle: "A ClearJobon",
    whyNew: [
      "Előre látható, munkakörre szabott konkrét kérdések — rejtett kulcsszócsapdák nélkül.",
      "Vállalt válaszadási határidő és kötelező, építő HR indoklás minden lezárásnál.",
      "Egyetlen őszinte profil: önéletrajz, valódi motiváció és hiteles munkastílus-kép.",
      "Kölcsönös megbízhatósági ráta és beépített naptár, hogy mindkét fél tartsa a szavát.",
    ],
    pillarsTitle: "Minden, ami valóban számít — felesleges sallangok nélkül.",
    pillars: [
      {
        title: "Konkrét feltételek, nulla kulcsszójáték",
        body: "A munkáltató egy kattintással kiválasztja, mi számít (tapasztalat, nyelvek, jogosítvány, erkölcsi vagy legfeljebb 3 saját kérdés). Nincs fekete dobozos AI-pontozás.",
      },
      {
        title: "Valódi ember a sablonlevelek helyett",
        body: "Regisztrációnál sem kényszerítünk egyetlen pozícióba. Elmondhatod, mit szeretsz és mit nem a munkában, plusz egy bújtatott vezetői és kommunikációs teszt segít megismerni téged.",
      },
      {
        title: "Élő követés & azonnali e-mail minden lépésről",
        body: "Nem kell találgatnod, megnyitották-e a CV-det. Minden státuszváltásról, interjúmeghívóról vagy elutasításról azonnal értesítést és e-mailt kapsz.",
      },
      {
        title: "Kölcsönös elszámoltathatóság & naptár",
        body: "A cégek mellett nyilvános a válaszadási vállalásuk és megbízhatósági rátájuk; az interjúidőpontokat pedig közvetlenül itt foglaljátok le.",
      },
    ],
    howTitle: "Hogyan működik a ClearJob három nyugodt lépésben",
    howToggle: {
      candidate: "Álláskeresőknek",
      employer: "Munkáltatóknak",
    },
    howCandidate: [
      [
        "01",
        "Hozd létre az őszinte profilodat",
        "Regisztrálj egy perc alatt kötelező munkakör-címke nélkül. Töltsd fel az önéletrajzod, írd le, miben érzed jól magad, és töltsd ki a 12 helyzetes, bújtatott munkastílus-tesztet.",
      ],
      [
        "02",
        "Lásd a feltételeket beadás előtt",
        "Minden hirdetésnél tisztán látod a kötelező elvárásokat, az opcionális bérsávot és a vállalt válaszidőt. Ha valamiben eltérés van, azonnal megtudod — és ha mégis vállalod, módosíthatod.",
      ],
      [
        "03",
        "Kövesd végig élőben a folyamatot",
        "Látod, mikor lép tovább a jelentkezésed, egy kattintással lefoglalhatod az interjúidőpontot, és mindenről azonnali e-mailt kapsz.",
      ],
    ],
    howEmployer: [
      [
        "01",
        "Add meg a tiszta elvárásokat percek alatt",
        "Kapcsold be, ami valóban kell (szakmai évek, akár több nyelv, jogosítvány, erkölcsi), és adj hozzá legfeljebb 3 saját kérdést — a bérsáv megadása opcionális.",
      ],
      [
        "02",
        "Csak a feltételeknek megfelelő jelöltek jussanak be",
        "Aki nem teljesít egy kizáró feltételt, még beküldés előtt udvarias, pontos választ kap. Te már az önéletrajzzal, az őszinte motivációval és a munkastílus-profillal találkozol.",
      ],
      [
        "03",
        "Kezeld átlátható Kanban táblán",
        "Hívd meg a jelölteket a naptáradból, zárd le egy kattintással a betöltött pozíciót, és építs magas, nyilvános megbízhatósági mutatót.",
      ],
    ],
    empTitle: "Átlátható hirdetési csomagok cégeknek, akik tisztelik a jelöltek idejét",
    empSub:
      "Álláskeresőknek a ClearJob örökre 100%-ban ingyenes. Munkáltatóként egyértelmű csomagárral hirdethetsz — benne a teljes vizuális Kanban ATS-szel, az előszűréssel és az automatikus e-mailekkel.",
    freeNote: "Álláskeresőknek örökre ingyenes",
    packages: [
      {
        tier: "Start Transzparens (29 900 Ft)",
        name: "Start Transzparens",
        price: "29 900 Ft",
        unit: "/ álláshirdetés · 30 nap",
        badge: "KKV-knak ideális",
        featured: false,
        features: [
          "30 napos megjelenés a nyilvános állásbörzén",
          "Vizuális Kanban jelentkezőkezelő (ATS)",
          "Valós idejű követés & automatikus e-mailek",
          "Indoklási sablonok & tömeges zárás",
        ],
      },
      {
        tier: "Pro Transparent ATS (59 900 Ft)",
        name: "Pro Transparent ATS",
        price: "59 900 Ft",
        unit: "/ álláshirdetés · 45 nap",
        badge: "Legnépszerűbb",
        featured: true,
        features: [
          "Minden a Start csomagból + 45 napos megjelenés",
          "Egyedi kizáró & szöveges előszűrő kérdések",
          "Beküldés előtti szűrés azonnali udvarias jelzéssel",
          "Beépített interjúnaptár & megbízhatósági védelem",
        ],
      },
      {
        tier: "Enterprise (119 000 Ft)",
        name: "Enterprise Korlátlan",
        price: "119 000 Ft",
        unit: "/ hó · akár 5 aktív hirdetés",
        badge: "Növekvő csapatoknak",
        featured: false,
        features: [
          "Akár 5 párhuzamosan futó aktív hirdetés",
          "Korlátlan egyedi előszűrő kérdések",
          "Több HR-es és szakmai vezető hozzáférése",
          "Hitelesített Transzparens Munkáltatói jelvény",
        ],
      },
    ],
    empCta: "Csomag kiválasztása & hirdetés",
    faqTitle: "Amire a legtöbben kíváncsiak",
    faqs: [
      [
        "Tényleg teljesen ingyenes a ClearJob álláskeresőknek?",
        "Igen, teljesen és örökre. A regisztráció, a munkastílus-teszt, a jelentkezések és a valós idejű értesítések is díjmentesek.",
      ],
      [
        "Miért nincs kulcsszavas AI CV-pontozás?",
        "A kulcsszószűrők sok kiváló jelöltet dobnak ki csak azért, mert más kifejezést használtak vagy több területről hoznak tapasztalatot. A konkrét, egyenes kérdések sokkal igazságosabbak.",
      ],
      [
        "Miért nem kötelező egy pozíció megadása regisztrációkor, és miért nincs cégenkénti motivációs levél?",
        "Mert egy ember nem egyetlen címke — lehet, hogy épp új terület felé nyitnál. A begyakorolt motivációs levelek helyett az általános motivációd, az energiát adó feladataid és a bújtatott munkastílus-profilod alapján látnak meg igazán.",
      ],
      [
        "A teljes toborzási folyamatot tudjuk itt kezelni munkáltatóként?",
        "Igen. Az előszűrő kérdések, a Kanban tábla, a jelöltek CV-je és munkastílus-profilja, az időpontfoglaló naptár és az e-mail értesítések mind egy helyen működnek.",
      ],
      [
        "Hol tárolják az adataimat?",
        "Minden adat biztonságos, EU-s szervereken fut, szigorúan a GDPR előírásai szerint kezelve — az önéletrajzodhoz csak azok a cégek férnek hozzá, ahová jelentkeztél.",
      ],
    ],
    ctaTitle: "Készen állsz egy tisztább, emberibb álláskeresésre?",
    ctaSub: "Álláskeresőknek örökre ingyenes. Profil vagy hirdetés pár perc alatt.",
    ctaCandidate: "Álláskeresői regisztráció",
    ctaEmployer: "Munkáltatói regisztráció",
    tagline: "Őszinte toborzás, konkrét válaszokra építve.",
  },
} as const;

export default function Landing({ onEnter }: Props) {
  const { lang } = useLang();
  const t = T[lang];
  const [previewRole, setPreviewRole] = useState<"candidate" | "employer">("candidate");
  const [howRole, setHowRole] = useState<"candidate" | "employer">("candidate");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileNav, setMobileNav] = useState(false);

  const activePreview =
    previewRole === "candidate" ? t.previewCandidate : t.previewEmployer;
  const activeHow = howRole === "candidate" ? t.howCandidate : t.howEmployer;

  return (
    <div className="landing-human min-h-screen bg-paper text-ink antialiased">
      {/* Header — bright, single-row, borderless */}
      <header className="sticky top-0 z-40 bg-paper/92 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-6">
          <a href="#" className="inline-flex items-center">
            <ClearJobLogo size="md" />
          </a>

          <nav className="hidden items-center gap-8 text-sm font-medium text-ink/70 md:flex">
            {t.nav.map(([label, href]) => (
              <a key={href} href={href} className="transition hover:text-ink">
                {label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-5 md:flex">
            <LangSwitcher minimal />
            <button
              type="button"
              onClick={() => onEnter({ action: "login" })}
              className="cursor-pointer text-sm font-medium text-ink/75 transition hover:text-ink"
            >
              {t.signIn}
            </button>
            <button
              type="button"
              onClick={() => onEnter({ action: "register", role: "candidate" })}
              className="cursor-pointer rounded-full bg-trust px-5 py-2.5 text-sm font-medium text-white transition hover:bg-trust-hover"
            >
              {t.getStarted}
            </button>
          </div>

          <div className="flex items-center gap-4 md:hidden">
            <LangSwitcher minimal />
            <button
              type="button"
              onClick={() => setMobileNav((v) => !v)}
              aria-label="Menu"
              className="cursor-pointer p-1 text-ink"
            >
              {mobileNav ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {mobileNav && (
          <div className="bg-paper px-6 pb-6 pt-2 md:hidden">
            <div className="space-y-3">
              {t.nav.map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileNav(false)}
                  className="block py-1.5 text-base font-medium text-ink/80"
                >
                  {label}
                </a>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onEnter({ action: "register", role: "candidate" })}
              className="mt-5 w-full cursor-pointer rounded-full bg-trust py-3 text-sm font-medium text-white"
            >
              {t.getStarted}
            </button>
          </div>
        )}
      </header>

      {/* Hero — atmospheric pastel wash + interactive two-perspective product showcase */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 h-[520px] bg-[radial-gradient(ellipse_at_top_right,_rgba(227,239,230,0.85),_transparent_62%),radial-gradient(ellipse_at_top_left,_rgba(242,245,240,0.9),_transparent_55%)]"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 pt-12 pb-24 lg:grid-cols-12 lg:gap-12 lg:pt-18 lg:pb-28">
          <div className="lg:col-span-6">
            <span className="inline-block rounded-full bg-mist px-4 py-1.5 text-xs font-medium text-trust-hover">
              {t.eyebrow}
            </span>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-ink sm:text-5xl lg:text-[3.35rem]">
              {t.heroTitle}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/70">{t.heroSub}</p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onEnter({ action: "jobs" })}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-trust px-7 py-3.5 text-sm font-medium text-white transition hover:bg-trust-hover"
              >
                <span>{t.heroCta}</span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => onEnter({ action: "register", role: "employer" })}
                className="cursor-pointer rounded-full bg-sand px-6 py-3.5 text-sm font-medium text-ink transition hover:bg-mist"
              >
                {t.heroLink}
              </button>
            </div>
            <p className="mt-7 text-xs font-medium tracking-wide text-ink/55">{t.heroTrust}</p>
          </div>

          {/* Interactive Two-Perspective ClearJob Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-[2rem] bg-gradient-to-br from-[#E3EFE6] via-[#EAF3EC] to-[#F2F5F0] p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-ink/60">{t.previewLabel}</span>
                <div className="inline-flex rounded-full bg-paper/90 p-1 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setPreviewRole("candidate")}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 transition ${
                      previewRole === "candidate"
                        ? "bg-trust text-white"
                        : "text-ink/70 hover:text-ink"
                    }`}
                  >
                    {t.previewToggle.candidate}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewRole("employer")}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 transition ${
                      previewRole === "employer"
                        ? "bg-trust text-white"
                        : "text-ink/70 hover:text-ink"
                    }`}
                  >
                    {t.previewToggle.employer}
                  </button>
                </div>
              </div>

              <div className="mt-5 rounded-2xl bg-white/95 p-6 shadow-[0_14px_40px_-20px_rgba(36,51,44,0.14)] sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-trust-hover">
                    {activePreview.badge}
                  </span>
                </div>
                <h2 className="mt-1.5 text-xl font-semibold text-ink sm:text-2xl">
                  {activePreview.title}
                </h2>

                <ol className="mt-6 space-y-4">
                  {activePreview.steps.map((step, idx) => (
                    <li key={step.title} className="flex items-start gap-3.5">
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                          step.state === "done"
                            ? "bg-trust text-white"
                            : step.state === "active"
                            ? "bg-mist text-trust-hover"
                            : "bg-sand text-ink/55"
                        }`}
                      >
                        {step.state === "done" ? <Check size={13} /> : idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-ink">{step.title}</p>
                        <p className="mt-0.5 text-sm leading-relaxed text-ink/65">
                          {step.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <p className="mt-4 px-1 text-xs leading-relaxed text-ink/70">
                {activePreview.note}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Contrast Band — Old way vs ClearJob */}
      <section id="why" className="scroll-mt-16 bg-sand py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
            {t.whyTitle}
          </h2>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl bg-paper/85 p-8 sm:p-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-warm">
                {t.whyOldTitle}
              </p>
              <ul className="mt-6 space-y-4">
                {t.whyOld.map((item) => (
                  <li key={item} className="flex items-start gap-3.5 text-base leading-relaxed text-ink/75">
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warm" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl bg-mist p-8 sm:p-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-trust-hover">
                {t.whyNewTitle}
              </p>
              <ul className="mt-6 space-y-4">
                {t.whyNew.map((item) => (
                  <li key={item} className="flex items-start gap-3.5 text-base leading-relaxed text-ink">
                    <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-trust text-white">
                      <Check size={12} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Four Real Pillars */}
      <section className="bg-paper py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
            {t.pillarsTitle}
          </h2>
          <div className="mt-14 grid gap-x-12 gap-y-12 md:grid-cols-2">
            {t.pillars.map((pillar, i) => {
              const Icon = [ShieldCheck, HeartHandshake, Mail, Calendar][i];
              return (
                <div key={pillar.title} className="flex items-start gap-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-mist text-trust-hover">
                    <Icon size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-ink">{pillar.title}</h3>
                    <p className="mt-2 max-w-md text-base leading-relaxed text-ink/70">
                      {pillar.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works — interactive audience switch */}
      <section id="how" className="scroll-mt-16 bg-mist py-24 text-ink">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="max-w-xl text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
              {t.howTitle}
            </h2>
            <div className="inline-flex rounded-full bg-paper/90 p-1 text-xs font-medium sm:text-sm">
              <button
                type="button"
                onClick={() => setHowRole("candidate")}
                className={`cursor-pointer rounded-full px-4 py-2 transition ${
                  howRole === "candidate"
                    ? "bg-trust text-white"
                    : "text-ink/70 hover:text-ink"
                }`}
              >
                {t.howToggle.candidate}
              </button>
              <button
                type="button"
                onClick={() => setHowRole("employer")}
                className={`cursor-pointer rounded-full px-4 py-2 transition ${
                  howRole === "employer"
                    ? "bg-trust text-white"
                    : "text-ink/70 hover:text-ink"
                }`}
              >
                {t.howToggle.employer}
              </button>
            </div>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {activeHow.map(([num, title, body]) => (
              <div key={num} className="rounded-3xl bg-paper/90 p-8">
                <span className="text-sm font-semibold text-warm">{num}</span>
                <h3 className="mt-3 text-xl font-semibold text-ink">{title}</h3>
                <p className="mt-2.5 text-base leading-relaxed text-ink/70">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For companies & Transparent Pricing */}
      <section id="employers" className="scroll-mt-16 bg-paper py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-block rounded-full bg-mist px-3.5 py-1 text-xs font-medium text-trust-hover">
                {t.freeNote}
              </span>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
                {t.empTitle}
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-ink/70">{t.empSub}</p>
            </div>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {t.packages.map((pkg) => (
              <div
                key={pkg.name}
                className={`flex flex-col justify-between rounded-3xl p-8 ${
                  pkg.featured ? "bg-mist" : "bg-sand"
                }`}
              >
                <div>
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
                      pkg.featured
                        ? "bg-trust text-white"
                        : "bg-paper text-trust-hover"
                    }`}
                  >
                    {pkg.badge}
                  </span>
                  <h3 className="mt-4 text-2xl font-semibold text-ink">{pkg.name}</h3>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                      {pkg.price}
                    </span>
                    <span className="text-xs text-ink/60">{pkg.unit}</span>
                  </div>
                  <ul className="mt-7 space-y-3 text-sm text-ink/80">
                    {pkg.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check size={16} className="mt-0.5 shrink-0 text-trust" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onEnter({
                      action: "register",
                      role: "employer",
                      packageTier: pkg.tier,
                    })
                  }
                  className={`mt-8 w-full cursor-pointer rounded-full py-3.5 text-sm font-medium transition ${
                    pkg.featured
                      ? "bg-trust text-white hover:bg-trust-hover"
                      : "bg-paper text-ink hover:bg-mist"
                  }`}
                >
                  {t.empCta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ — sand band, soft borderless surfaces */}
      <section id="faq" className="scroll-mt-16 bg-sand py-24">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
            {t.faqTitle}
          </h2>
          <div className="mt-10 space-y-3">
            {t.faqs.map(([q, a], i) => {
              const isOpen = openFaq === i;
              return (
                <div key={q} className="rounded-2xl bg-paper/85 transition hover:bg-paper">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left text-base font-semibold text-ink"
                  >
                    <span>{q}</span>
                    <ChevronDown
                      size={18}
                      className={`shrink-0 text-ink/55 transition ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {isOpen && (
                    <p className="px-6 pb-5 text-sm leading-relaxed text-ink/70">{a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA — light, calm, welcoming */}
      <section className="bg-mist py-24 text-center text-ink">
        <div className="mx-auto max-w-2xl px-6">
          <h2 className="text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
            {t.ctaTitle}
          </h2>
          <p className="mt-3 text-base text-ink/70">{t.ctaSub}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onEnter({ action: "register", role: "candidate" })}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-trust px-7 py-3.5 text-sm font-medium text-white transition hover:bg-trust-hover"
            >
              <span>{t.ctaCandidate}</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              onClick={() => onEnter({ action: "register", role: "employer" })}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-paper px-7 py-3.5 text-sm font-medium text-ink transition hover:bg-white"
            >
              <span>{t.ctaEmployer}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Footer — minimal, borderless */}
      <footer className="bg-paper py-14">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6">
          <div>
            <ClearJobLogo size="sm" />
            <p className="mt-2 text-sm text-ink/60">{t.tagline}</p>
          </div>
          <div className="flex items-center gap-6">
            <LangSwitcher minimal />
            <span className="text-sm text-ink/50">© {new Date().getFullYear()} ClearJob</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
