import { useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import ClearJobLogo from "./components/ClearJobLogo";
import { LangSwitcher, useLang } from "./i18n";

type Props = { onEnter: () => void };

const T = {
  en: {
    nav: [
      ["How it works", "#how"],
      ["For companies", "#employers"],
      ["FAQ", "#faq"],
    ],
    signIn: "Sign in",
    getStarted: "Get started",
    heroTitle: "A job search where people actually write back.",
    heroSub:
      "No algorithm silently rejecting your CV over missing keywords. Answer a few honest questions up front, and hear back from real people.",
    heroCta: "Find your next role",
    heroLink: "I'm hiring",
    demoLabel: "Try a quick check",
    demoQuestion: "How many days a week can you come into the office?",
    demoOk: "Great — your application goes straight to a real person on the team.",
    demoBlocked:
      "This role needs at least 4 office days, so we tell you right away instead of making you wait. If 4 works for you, just tap 4.",
    principlesTitle: "Built on straight talk, not keyword games.",
    principles: [
      [
        "Real people read every match",
        "Your background shouldn't be judged by a word-matching script. When the basics fit, an actual human reviews your profile.",
      ],
      [
        "Clear expectations before you apply",
        "You see the office policy, must-have requirements, and — when listed — the salary range before spending an hour tailoring a cover letter.",
      ],
      [
        "Honest notice if something doesn't fit",
        "If a mandatory requirement doesn't line up, you find out immediately with a clear, polite reason — never weeks of silence.",
      ],
      [
        "A promised reply window",
        "Companies commit to a clear response deadline, and you can follow every step of your application live.",
      ],
    ],
    howTitle: "Three calm steps — zero black holes.",
    steps: [
      [
        "01",
        "Share your profile once",
        "Upload your CV and tell us in plain words what kind of work you do.",
      ],
      [
        "02",
        "Answer a few concrete questions",
        "Instead of hidden keyword traps, every role asks a handful of honest, practical questions.",
      ],
      [
        "03",
        "Hear back from the team",
        "Track every update live and get instant notifications by email whenever someone moves your application forward.",
      ],
    ],
    empTitle: "Spend your time with people who actually fit the role.",
    empSub:
      "Add your role's concrete dealbreakers up front. Candidates who can't meet one get a respectful, immediate explanation before submitting — saving your team hours of inbox sorting.",
    empBullets: [
      "Custom practical questions tailored to each role",
      "Simple visual board to move candidates through stages",
      "Automatic email updates so nobody is left wondering",
      "Public reliability score that builds real candidate trust",
    ],
    empCta: "Post a job",
    empStats: [
      ["0", "Keyword CV rejections"],
      ["Instant", "Feedback when a criterion differs"],
      ["100%", "Pre-qualified applicants"],
      ["Human", "Review on every submission"],
    ],
    faqTitle: "Questions people usually ask",
    faqs: [
      [
        "Is ClearJob free for job seekers?",
        "Yes. Creating your profile, applying, and tracking every step is completely free, always.",
      ],
      [
        "Why don't you use AI keyword CV scoring?",
        "Automated keyword filters routinely reject great people just because they phrased a skill differently. We believe clear, concrete questions are fairer and faster for both sides.",
      ],
      [
        "Can our team manage the whole hiring process here?",
        "Yes. You get custom screening questions, a visual candidate board, interview slot booking, and automatic emails in one place.",
      ],
      [
        "Where is my data stored?",
        "Everything lives on secure EU servers and is handled strictly in line with GDPR.",
      ],
    ],
    ctaTitle: "Ready for a more human way to hire — and get hired?",
    ctaSub: "Free for candidates, always.",
    ctaCta: "Create free account",
    tagline: "Honest hiring built on real answers.",
  },
  hu: {
    nav: [
      ["Hogyan működik", "#how"],
      ["Cégeknek", "#employers"],
      ["GYIK", "#faq"],
    ],
    signIn: "Belépés",
    getStarted: "Kezdjük",
    heroTitle: "Álláskeresés, ahol tényleg kapsz választ.",
    heroSub:
      "Nem dobja ki az önéletrajzodat egy algoritmus kulcsszavak miatt. Pár egyenes kérdésre válaszolsz előre, és valódi emberektől kapsz őszinte visszajelzést.",
    heroCta: "Állások böngészése",
    heroLink: "Munkáltató vagyok",
    demoLabel: "Próbáld ki élőben",
    demoQuestion: "Hány napot tudsz hetente az irodából dolgozni?",
    demoOk: "Szuper — a jelentkezésed egyenesen egy valódi emberhez kerül.",
    demoBlocked:
      "Ehhez a munkához legalább heti 4 irodai nap kell, ezért rögtön őszintén szólunk ahelyett, hogy várakoztatnánk. Ha mégis belefér, válaszd a 4-et.",
    principlesTitle: "Egyenes beszédre épül, nem kulcsszóvadászatra.",
    principles: [
      [
        "Valódi emberek nézik át a profilodat",
        "Nem egy szótár-ellenőrző program dönt rólad. Ha az alapfeltételek rendben vannak, hús-vér ember olvassa el a jelentkezésed.",
      ],
      [
        "Mindent előre látsz, mielőtt jelentkezel",
        "Még a jelentkezés előtt látod a bejárási elvárást, a konkrét feltételeket és — ha meg van adva — a bérsávot.",
      ],
      [
        "Azonnali, őszinte jelzés eltérésnél",
        "Ha egy kötelező feltétel nem találkozik, rögtön kulturált visszajelzést kapsz a pontos okkal — nincs hetekig tartó csend.",
      ],
      [
        "Ígért válaszidő minden hirdetésnél",
        "A munkáltatók vállalják a visszajelzési határidőt, te pedig élőben látod, éppen hol tart a jelentkezésed.",
      ],
    ],
    howTitle: "Három nyugodt lépés — semmi fekete lyuk.",
    steps: [
      [
        "01",
        "Töltsd fel a profilod egyszer",
        "Csatold az önéletrajzod, és írd le egyszerűen, mivel foglalkozol.",
      ],
      [
        "02",
        "Válaszolj pár egyenes kérdésre",
        "Rejtett kulcsszószűrés helyett minden pozíciónál néhány konkrét, gyakorlati kérdést kapsz.",
      ],
      [
        "03",
        "Kövess mindent és kapj választ",
        "Élőben látod az összes lépést, és azonnal jön az e-mail, amint a csapat továbbmozgatja a jelentkezésed.",
      ],
    ],
    empTitle: "Azokkal beszélgess, akik tényleg passzolnak a pozícióhoz.",
    empSub:
      "Add meg előre a munkakör konkrét alapfeltételeit. Aki nem tudja vállalni valamelyiket, még beküldés előtt udvarias tájékoztatást kap — így senki sem veszít időt és pénzt.",
    empBullets: [
      "Egyedi, munkakörre szabott előszűrő kérdések",
      "Átlátható vizuális tábla a csapatnak",
      "Automatikus e-mail értesítés minden egyes lépésről",
      "Nyilvános megbízhatósági ráta, ami valódi bizalmat ad",
    ],
    empCta: "Hirdetés feladása",
    empStats: [
      ["0", "Kulcsszavas elutasítás"],
      ["Azonnali", "Őszinte jelzés eltérésnél"],
      ["100%", "Alapfeltételeknek megfelelő jelölt"],
      ["Emberi", "Döntés minden beérkezőnél"],
    ],
    faqTitle: "Amire a legtöbben kíváncsiak",
    faqs: [
      [
        "Ingyenes a ClearJob álláskeresőknek?",
        "Igen. A profil létrehozása, a jelentkezés és a követés teljesen és örökre ingyenes.",
      ],
      [
        "Miért nincs kulcsszavas AI CV-pontozás?",
        "A kulcsszószűrők rengeteg jó jelöltet dobnak ki csak azért, mert máshogy fogalmaztak. Szerintünk néhány egyenes kérdés sokkal igazságosabb és gyorsabb mindenkinek.",
      ],
      [
        "Használhatjuk a teljes toborzási folyamatunkra?",
        "Igen. Az egyedi kérdések mellett itt van a vizuális jelölttábla, az interjú-időpontfoglaló és az automatikus e-mail küldés is.",
      ],
      [
        "Hol tárolják az adataimat?",
        "Minden adat biztonságos, EU-s szervereken fut, a GDPR előírásai szerint kezelve.",
      ],
    ],
    ctaTitle: "Készen állsz egy őszintébb, emberibb álláskeresésre?",
    ctaSub: "Jelölteknek örökre ingyenes.",
    ctaCta: "Ingyenes regisztráció",
    tagline: "Őszinte toborzás, konkrét válaszokra építve.",
  },
} as const;

export default function Landing({ onEnter }: Props) {
  const { lang } = useLang();
  const t = T[lang];
  const [demoDays, setDemoDays] = useState<number>(4);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileNav, setMobileNav] = useState(false);

  return (
    <div className="landing-human min-h-screen bg-paper text-ink antialiased">
      {/* Header — bright, warm, borderless */}
      <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-6">
          <a href="#" className="inline-flex items-center">
            <ClearJobLogo size="md" />
          </a>

          <nav className="hidden items-center gap-9 text-sm font-medium text-ink/70 md:flex">
            {t.nav.map(([label, href]) => (
              <a key={href} href={href} className="transition hover:text-ink">
                {label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-6 md:flex">
            <LangSwitcher minimal />
            <button
              type="button"
              onClick={onEnter}
              className="cursor-pointer text-sm font-medium text-ink/75 transition hover:text-ink"
            >
              {t.signIn}
            </button>
            <button
              type="button"
              onClick={onEnter}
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
              onClick={onEnter}
              className="mt-5 w-full cursor-pointer rounded-full bg-trust py-3 text-sm font-medium text-white"
            >
              {t.getStarted}
            </button>
          </div>
        )}
      </header>

      {/* Hero — bright, asymmetric, interactive */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pt-12 pb-24 md:grid-cols-12 md:gap-14 md:pt-20 md:pb-32">
        <div className="md:col-span-6">
          <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-ink sm:text-5xl lg:text-[3.5rem]">
            {t.heroTitle}
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink/70">{t.heroSub}</p>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={onEnter}
              className="cursor-pointer rounded-full bg-trust px-7 py-3.5 text-sm font-medium text-white transition hover:bg-trust-hover"
            >
              {t.heroCta}
            </button>
            <a
              href="#employers"
              className="text-sm font-medium text-trust underline-offset-4 transition hover:text-trust-hover hover:underline"
            >
              {t.heroLink}
            </a>
          </div>
        </div>

        {/* Interactive borderless screening preview */}
        <div className="md:col-span-6">
          <div className="rounded-3xl bg-mist p-8 sm:p-10">
            <p className="text-sm font-medium text-ink/55">{t.demoLabel}</p>
            <h2 className="mt-2.5 text-xl font-semibold leading-snug text-ink sm:text-2xl">
              {t.demoQuestion}
            </h2>
            <div className="mt-7 grid grid-cols-4 gap-3">
              {[2, 3, 4, 5].map((days) => {
                const selected = demoDays === days;
                return (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setDemoDays(days)}
                    className={`cursor-pointer rounded-full py-3.5 text-base font-medium transition ${
                      selected
                        ? "bg-trust text-white"
                        : "bg-white text-ink hover:bg-white/80"
                    }`}
                  >
                    {days}
                  </button>
                );
              })}
            </div>
            <p
              className={`mt-6 text-sm leading-relaxed transition ${
                demoDays >= 4 ? "font-medium text-trust" : "font-medium text-warm"
              }`}
            >
              {demoDays >= 4 ? t.demoOk : t.demoBlocked}
            </p>
          </div>
        </div>
      </section>

      {/* Philosophy / Principles — soft sand band, zero borders */}
      <section className="bg-sand py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
            {t.principlesTitle}
          </h2>
          <div className="mt-14 grid gap-x-14 gap-y-12 md:grid-cols-2">
            {t.principles.map(([title, body]) => (
              <div key={title}>
                <h3 className="text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-2.5 max-w-md text-base leading-relaxed text-ink/70">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works — light mist band, warm terracotta step numbers */}
      <section id="how" className="scroll-mt-16 bg-mist py-24 text-ink">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
            {t.howTitle}
          </h2>
          <div className="mt-14 grid gap-12 md:grid-cols-3">
            {t.steps.map(([num, title, body]) => (
              <div key={num}>
                <span className="text-sm font-semibold text-warm">{num}</span>
                <h3 className="mt-3 text-xl font-semibold text-ink">{title}</h3>
                <p className="mt-2.5 text-base leading-relaxed text-ink/70">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For companies — paper band, tonal borderless blocks */}
      <section id="employers" className="scroll-mt-16 bg-paper py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
              {t.empTitle}
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ink/70">{t.empSub}</p>
            <ul className="mt-8 space-y-3.5 text-base text-ink/80">
              {t.empBullets.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warm" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={onEnter}
              className="mt-9 cursor-pointer rounded-full bg-trust px-7 py-3.5 text-sm font-medium text-white transition hover:bg-trust-hover"
            >
              {t.empCta}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-6">
            {t.empStats.map(([val, label], i) => (
              <div
                key={label}
                className={`rounded-3xl p-7 ${
                  i === 0 || i === 3 ? "bg-sand" : "bg-mist"
                }`}
              >
                <p className="text-3xl font-semibold tracking-tight text-trust sm:text-4xl">
                  {val}
                </p>
                <p className="mt-2 text-sm leading-snug text-ink/70">{label}</p>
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
                <div key={q} className="rounded-2xl bg-paper/80 transition hover:bg-paper">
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
          <p className="mt-3 text-base text-ink/65">{t.ctaSub}</p>
          <button
            type="button"
            onClick={onEnter}
            className="mt-8 cursor-pointer rounded-full bg-trust px-8 py-3.5 text-sm font-medium text-white transition hover:bg-trust-hover"
          >
            {t.ctaCta}
          </button>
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
