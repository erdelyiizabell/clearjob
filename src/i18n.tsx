import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "hu";

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Pick the string for the current language */
  tr: <T>(v: { en: T; hu: T }) => T;
};

const LangContext = createContext<Ctx | null>(null);

function initialLang(): Lang {
  const saved = localStorage.getItem("lang");
  if (saved === "en" || saved === "hu") return saved;
  return navigator.language?.toLowerCase().startsWith("hu") ? "hu" : "en";
}

const META = {
  en: {
    title: "ClearJob — Transparent job platform & question-based ATS",
    description:
      "No keyword-based CV rejection, no unanswered applications. Screen on concrete answers, track your CV in real time, and get guaranteed human feedback.",
  },
  hu: {
    title: "ClearJob — 100%-ban transzparens állásportál és kérdés-alapú ATS",
    description:
      "Nincs kulcsszavas CV-kiszórás és nincs válasz nélküli jelentkezés. Konkrét válaszokra épülő előszűrés, valós idejű követés és garantált emberi visszajelzés.",
  },
};

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = (l: Lang) => {
    localStorage.setItem("lang", l);
    setLangState(l);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = META[lang].title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", META[lang].description);
  }, [lang]);

  return (
    <LangContext.Provider value={{ lang, setLang, tr: (v) => v[lang] }}>{children}</LangContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used inside LangProvider");
  return ctx;
}

export function LangSwitcher({
  className = "",
  dark = false,
  minimal = false,
}: {
  className?: string;
  dark?: boolean;
  minimal?: boolean;
}) {
  const { lang, setLang } = useLang();
  if (minimal) {
    return (
      <div className={`inline-flex items-center gap-1.5 text-sm ${className}`} role="group" aria-label="Language">
        <button
          type="button"
          onClick={() => setLang("en")}
          aria-pressed={lang === "en"}
          className={`cursor-pointer transition ${
            lang === "en" ? "font-semibold text-ink" : "text-ink/45 hover:text-ink/80"
          }`}
        >
          EN
        </button>
        <span className="text-ink/25">/</span>
        <button
          type="button"
          onClick={() => setLang("hu")}
          aria-pressed={lang === "hu"}
          className={`cursor-pointer transition ${
            lang === "hu" ? "font-semibold text-ink" : "text-ink/45 hover:text-ink/80"
          }`}
        >
          HU
        </button>
      </div>
    );
  }
  return (
    <div
      className={`inline-flex rounded-lg border p-0.5 text-xs font-semibold ${
        dark ? "border-white/20" : "border-sage-border bg-white"
      } ${className}`}
      role="group"
      aria-label="Language"
    >
      {(["en", "hu"] as Lang[]).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded-md px-2.5 py-1 uppercase transition ${
            lang === l
              ? dark
                ? "bg-white text-sage-dark"
                : "bg-sage-dark text-white"
              : dark
                ? "text-white/70 hover:text-white"
                : "text-sage-dark/60 hover:text-sage-dark"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

