export type ScreeningQuestionType = "yes_no" | "single_choice" | "min_number" | "short_text";

export type ScreeningPresetKey =
  | "experience"
  | "language"
  | "office_days"
  | "license"
  | "clean_record"
  | "salary_fit";

export interface ScreeningQuestion {
  id: string;
  question: string;
  type: ScreeningQuestionType;
  required: boolean;
  isDealbreaker: boolean;
  presetKey?: ScreeningPresetKey;
  expectedYesNo?: "yes" | "no";
  options?: string[];
  acceptedOptions?: string[];
  minValue?: number;
  maxValue?: number;
  unit?: string;
  rejectionMessage?: string;
}

export type LanguageLevel = "A2" | "B1" | "B2" | "C1";

export interface LanguageRequirement {
  id: string;
  language: string;
  minLevel: LanguageLevel;
  isDealbreaker: boolean;
}

export interface BasicCriteriaState {
  experienceEnabled: boolean;
  experienceMinYears: number;
  experienceDealbreaker: boolean;

  languages: LanguageRequirement[];

  officeDaysEnabled: boolean;
  officeMinDays: number;
  officeDaysDealbreaker: boolean;

  licenseMode: "none" | "B" | "other";
  licenseOther: string;
  licenseDealbreaker: boolean;

  cleanRecordEnabled: boolean;
  cleanRecordDealbreaker: boolean;

  salaryFitEnabled: boolean;
  salaryFitDealbreaker: boolean;
}

export const DEFAULT_BASIC_CRITERIA: BasicCriteriaState = {
  experienceEnabled: false,
  experienceMinYears: 2,
  experienceDealbreaker: true,

  languages: [],

  officeDaysEnabled: false,
  officeMinDays: 3,
  officeDaysDealbreaker: true,

  licenseMode: "none",
  licenseOther: "",
  licenseDealbreaker: true,

  cleanRecordEnabled: false,
  cleanRecordDealbreaker: true,

  salaryFitEnabled: false,
  salaryFitDealbreaker: true,
};

export function createDefaultBasicCriteria(): BasicCriteriaState {
  return { ...DEFAULT_BASIC_CRITERIA, languages: [] };
}

const LEVEL_ORDER: LanguageLevel[] = ["A2", "B1", "B2", "C1"];
const LEVEL_OPTION_LABELS = ["A2", "B1", "B2", "C1/C2"];

export function basicCriteriaToQuestions(
  basic: BasicCriteriaState,
  opts: { workMode: string; hasSalary: boolean; salaryLabel?: string; lang: "en" | "hu" }
): ScreeningQuestion[] {
  const out: ScreeningQuestion[] = [];
  const { lang } = opts;

  if (basic.experienceEnabled) {
    const years = Math.max(1, Number(basic.experienceMinYears) || 1);
    out.push({
      id: "basic-experience",
      presetKey: "experience",
      question:
        lang === "hu"
          ? "Hány év releváns szakmai tapasztalattal rendelkezel ezen a területen?"
          : "How many years of relevant experience do you have in this field?",
      type: "min_number",
      required: true,
      isDealbreaker: basic.experienceDealbreaker,
      minValue: years,
      unit: lang === "hu" ? "év" : "years",
      rejectionMessage:
        lang === "hu"
          ? `Ehhez a pozícióhoz legalább ${years} év releváns szakmai tapasztalat szükséges.`
          : `This role requires at least ${years} year(s) of relevant experience.`,
    });
  }

  for (const item of basic.languages) {
    const langName = item.language.trim();
    if (!langName) continue;
    const minIdx = Math.max(0, LEVEL_ORDER.indexOf(item.minLevel));
    const acceptedOptions = LEVEL_OPTION_LABELS.slice(minIdx);
    out.push({
      id: `basic-language-${item.id}`,
      presetKey: "language",
      question:
        lang === "hu"
          ? `Milyen szinten beszélsz ${langName} nyelven?`
          : `What is your working level in ${langName}?`,
      type: "single_choice",
      required: true,
      isDealbreaker: item.isDealbreaker,
      options: LEVEL_OPTION_LABELS,
      acceptedOptions,
      rejectionMessage:
        lang === "hu"
          ? `Ehhez a munkakörhöz legalább ${item.minLevel} szintű ${langName} nyelvtudás szükséges.`
          : `This role requires at least ${item.minLevel}-level ${langName} proficiency.`,
    });
  }

  if (basic.officeDaysEnabled && opts.workMode !== "Távmunka") {
    const days = Math.min(5, Math.max(1, Number(basic.officeMinDays) || 1));
    out.push({
      id: "basic-office-days",
      presetKey: "office_days",
      question:
        lang === "hu"
          ? "Hány napot tudsz hetente az irodából dolgozni?"
          : "How many days per week can you work on-site from the office?",
      type: "min_number",
      required: true,
      isDealbreaker: basic.officeDaysDealbreaker,
      minValue: days,
      unit: lang === "hu" ? "nap/hét" : "days/week",
      rejectionMessage:
        lang === "hu"
          ? `Ennél a pozíciónál legalább heti ${days} irodai jelenlét szükséges.`
          : `This role requires at least ${days} on-site office day(s) per week.`,
    });
  }

  if (basic.licenseMode !== "none") {
    const cat =
      basic.licenseMode === "B"
        ? lang === "hu"
          ? "B kategóriás"
          : "Category B"
        : basic.licenseOther.trim() || (lang === "hu" ? "érvényes" : "valid");
    out.push({
      id: "basic-license",
      presetKey: "license",
      question:
        lang === "hu"
          ? `Rendelkezel érvényes ${cat} jogosítvánnyal?`
          : `Do you hold a valid ${cat} driving license?`,
      type: "yes_no",
      required: true,
      isDealbreaker: basic.licenseDealbreaker,
      expectedYesNo: "yes",
      rejectionMessage:
        lang === "hu"
          ? `A munkakör betöltéséhez érvényes ${cat} jogosítvány szükséges.`
          : `A valid ${cat} driving license is required for this role.`,
    });
  }

  if (basic.cleanRecordEnabled) {
    out.push({
      id: "basic-clean-record",
      presetKey: "clean_record",
      question:
        lang === "hu"
          ? "Rendelkezel (vagy belépésig ki tudsz váltani) tiszta erkölcsi bizonyítvánnyal?"
          : "Do you have (or can you provide before start) a clean criminal record certificate?",
      type: "yes_no",
      required: true,
      isDealbreaker: basic.cleanRecordDealbreaker,
      expectedYesNo: "yes",
      rejectionMessage:
        lang === "hu"
          ? "A pozíció betöltéséhez tiszta erkölcsi bizonyítvány bemutatása szükséges."
          : "A clean criminal record certificate is mandatory for this position.",
    });
  }

  if (basic.salaryFitEnabled && opts.hasSalary) {
    const rangeHint = opts.salaryLabel ? ` (${opts.salaryLabel})` : "";
    out.push({
      id: "basic-salary-fit",
      presetKey: "salary_fit",
      question:
        lang === "hu"
          ? `A bérigényed belefér a megadott bérsávba${rangeHint}?`
          : `Does your salary expectation fit within the listed range${rangeHint}?`,
      type: "yes_no",
      required: true,
      isDealbreaker: basic.salaryFitDealbreaker,
      expectedYesNo: "yes",
      rejectionMessage:
        lang === "hu"
          ? "A jelenlegi keretünk sajnos nem teszi lehetővé a megadott bérsávon túli ajánlatot."
          : "Unfortunately our budget for this position cannot exceed the listed salary range.",
    });
  }

  return out;
}

export function splitScreeningQuestions(
  questions: ScreeningQuestion[] | undefined
): { basic: BasicCriteriaState; custom: ScreeningQuestion[] } {
  const basic: BasicCriteriaState = createDefaultBasicCriteria();
  const custom: ScreeningQuestion[] = [];

  for (const q of questions ?? []) {
    const key =
      q.presetKey ??
      (q.id === "basic-experience"
        ? "experience"
        : q.id === "basic-language" || q.id.startsWith("basic-language-")
          ? "language"
          : q.id === "basic-office-days"
            ? "office_days"
            : q.id === "basic-license"
              ? "license"
              : q.id === "basic-clean-record"
                ? "clean_record"
                : q.id === "basic-salary-fit"
                  ? "salary_fit"
                  : undefined);

    if (key === "experience") {
      basic.experienceEnabled = true;
      basic.experienceMinYears = q.minValue ?? 2;
      basic.experienceDealbreaker = q.isDealbreaker;
    } else if (key === "language") {
      const firstAccepted = q.acceptedOptions?.[0] ?? "B2";
      const minLevel: LanguageLevel = firstAccepted.startsWith("C1")
        ? "C1"
        : firstAccepted === "B1"
          ? "B1"
          : firstAccepted === "A2"
            ? "A2"
            : "B2";
      const matchHu = q.question.match(/beszélsz\s+(.+?)\s+nyelven/i);
      const matchEn = q.question.match(/level in\s+(.+?)\?/i);
      const language = (matchHu?.[1] ?? matchEn?.[1] ?? "").trim();
      const parsedId = q.id.replace(/^basic-language-?/, "").trim();
      basic.languages.push({
        id: parsedId || `lang-${basic.languages.length + 1}`,
        language,
        minLevel,
        isDealbreaker: q.isDealbreaker,
      });
    } else if (key === "office_days") {
      basic.officeDaysEnabled = true;
      basic.officeMinDays = q.minValue ?? 3;
      basic.officeDaysDealbreaker = q.isDealbreaker;
    } else if (key === "license") {
      basic.licenseDealbreaker = q.isDealbreaker;
      if (/(\bB\b|Category B|B kategóriás)/i.test(q.question)) {
        basic.licenseMode = "B";
      } else {
        basic.licenseMode = "other";
        const mHu = q.question.match(/érvényes\s+(.+?)\s+jogosítvány/i);
        const mEn = q.question.match(/valid\s+(.+?)\s+driving license/i);
        basic.licenseOther = (mHu?.[1] ?? mEn?.[1] ?? "").trim();
      }
    } else if (key === "clean_record") {
      basic.cleanRecordEnabled = true;
      basic.cleanRecordDealbreaker = q.isDealbreaker;
    } else if (key === "salary_fit") {
      basic.salaryFitEnabled = true;
      basic.salaryFitDealbreaker = q.isDealbreaker;
    } else if (custom.length < 3) {
      custom.push(q);
    }
  }

  return { basic, custom };
}

export interface ScreeningAnswer {
  questionId: string;
  question: string;
  type: ScreeningQuestionType;
  answer: string;
  displayAnswer: string;
  isDealbreaker: boolean;
  passed: boolean;
  failureReason?: string;
}

export interface ScreeningEvaluation {
  answers: ScreeningAnswer[];
  missingQuestionIds: string[];
  failedDealbreakers: ScreeningAnswer[];
  allPassed: boolean;
}

function buildDefaultFailureReason(q: ScreeningQuestion, lang: "en" | "hu"): string {
  if (q.rejectionMessage && q.rejectionMessage.trim()) {
    return q.rejectionMessage.trim();
  }
  if (q.type === "yes_no") {
    const expected = q.expectedYesNo ?? "yes";
    if (lang === "hu") {
      return `Ehhez a pozícióhoz a(z) „${expected === "yes" ? "Igen" : "Nem"}” válasz a kötelező feltétel ennél a kérdésnél.`;
    }
    return `This position requires "${expected === "yes" ? "Yes" : "No"}" for this criterion.`;
  }
  if (q.type === "single_choice") {
    const accepted = (q.acceptedOptions ?? []).join(", ");
    if (lang === "hu") {
      return accepted
        ? `A pozícióhoz az alábbi elfogadott opciók valamelyike szükséges: ${accepted}.`
        : `A választott opció nem felel meg a pozíció kötelező feltételének.`;
    }
    return accepted
      ? `This position requires one of the following options: ${accepted}.`
      : `Your selection does not meet the mandatory criterion for this role.`;
  }
  if (q.type === "min_number") {
    const u = q.unit ? ` ${q.unit}` : "";
    if (q.minValue !== undefined && q.maxValue !== undefined) {
      return lang === "hu"
        ? `A pozícióhoz ${q.minValue}–${q.maxValue}${u} közötti érték szükséges.`
        : `This role requires a value between ${q.minValue} and ${q.maxValue}${u}.`;
    }
    if (q.minValue !== undefined) {
      return lang === "hu"
        ? `A pozícióhoz legalább ${q.minValue}${u} szükséges.`
        : `This role requires at least ${q.minValue}${u}.`;
    }
    if (q.maxValue !== undefined) {
      return lang === "hu"
        ? `A pozícióhoz legfeljebb ${q.maxValue}${u} elfogadott.`
        : `This role accepts at most ${q.maxValue}${u}.`;
    }
  }
  return lang === "hu"
    ? "A megadott válasz nem felel meg a pozíció kötelező alapfeltételének."
    : "Your answer does not meet a mandatory requirement for this role.";
}

export function evaluateScreening(
  questions: ScreeningQuestion[],
  rawAnswers: Record<string, string>,
  lang: "en" | "hu"
): ScreeningEvaluation {
  const answers: ScreeningAnswer[] = [];
  const missingQuestionIds: string[] = [];
  const failedDealbreakers: ScreeningAnswer[] = [];

  for (const q of questions) {
    const raw = (rawAnswers[q.id] ?? "").trim();

    if (q.required && !raw) {
      missingQuestionIds.push(q.id);
      continue;
    }

    if (q.type === "min_number" && raw) {
      const num = Number(raw.replace(",", "."));
      if (!Number.isFinite(num)) {
        missingQuestionIds.push(q.id);
        continue;
      }
    }

    if (!raw) {
      continue;
    }

    let displayAnswer = raw;
    let passed = true;
    const isDealbreaker = q.type === "short_text" ? false : q.isDealbreaker;

    if (q.type === "yes_no") {
      displayAnswer =
        lang === "hu"
          ? raw === "yes"
            ? "Igen"
            : "Nem"
          : raw === "yes"
            ? "Yes"
            : "No";
      if (isDealbreaker) {
        passed = raw === (q.expectedYesNo ?? "yes");
      }
    } else if (q.type === "single_choice") {
      displayAnswer = raw;
      if (isDealbreaker && q.acceptedOptions && q.acceptedOptions.length > 0) {
        passed = q.acceptedOptions.includes(raw);
      }
    } else if (q.type === "min_number") {
      const num = Number(raw.replace(",", "."));
      displayAnswer = q.unit ? `${raw} ${q.unit}` : raw;
      if (isDealbreaker) {
        if (q.minValue !== undefined && num < q.minValue) {
          passed = false;
        }
        if (q.maxValue !== undefined && num > q.maxValue) {
          passed = false;
        }
      }
    } else {
      // short_text never auto-rejects
      passed = true;
    }

    const failureReason = passed ? undefined : buildDefaultFailureReason(q, lang);
    const item: ScreeningAnswer = {
      questionId: q.id,
      question: q.question,
      type: q.type,
      answer: raw,
      displayAnswer,
      isDealbreaker,
      passed,
      failureReason,
    };
    answers.push(item);
    if (!passed && isDealbreaker) {
      failedDealbreakers.push(item);
    }
  }

  return {
    answers,
    missingQuestionIds,
    failedDealbreakers,
    allPassed: missingQuestionIds.length === 0 && failedDealbreakers.length === 0,
  };
}

function makeQuestionId(): string {
  return `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function getScreeningPresets(
  lang: "en" | "hu"
): Array<{ label: string; create: () => ScreeningQuestion }> {
  if (lang === "hu") {
    return [
      {
        label: "+ Irodai jelenlét (nap/hét)",
        create: () => ({
          id: makeQuestionId(),
          question: "Hány napot tudsz hetente az irodából dolgozni?",
          type: "min_number",
          required: true,
          isDealbreaker: true,
          minValue: 4,
          unit: "nap/hét",
          rejectionMessage:
            "Ennél a pozíciónál a csapatmunka miatt legalább heti 4 irodai nap vállalása szükséges.",
        }),
      },
      {
        label: "+ Munkavállalási engedély",
        create: () => ({
          id: makeQuestionId(),
          question: "Rendelkezel érvényes magyar / EU-s munkavállalási jogosultsággal?",
          type: "yes_no",
          required: true,
          isDealbreaker: true,
          expectedYesNo: "yes",
          rejectionMessage:
            "A pozíció betöltéséhez érvényes magyar vagy EU-s munkavállalási jogosultság szükséges.",
        }),
      },
      {
        label: "+ Nyelvtudás (pl. angol B2)",
        create: () => ({
          id: makeQuestionId(),
          question: "Milyen szintű a kommunikációképes angol nyelvtudásod?",
          type: "single_choice",
          required: true,
          isDealbreaker: true,
          options: ["A2", "B1", "B2", "C1/C2"],
          acceptedOptions: ["B2", "C1/C2"],
          rejectionMessage:
            "A nemzetközi csapatmunka miatt legalább B2 szintű angol nyelvtudás szükséges ehhez a szerepkörhöz.",
        }),
      },
      {
        label: "+ Bérsáv kompatibilitás",
        create: () => ({
          id: makeQuestionId(),
          question: "A bruttó bérigényed belefér a hirdetésben megadott nyilvános bérsávba?",
          type: "yes_no",
          required: true,
          isDealbreaker: true,
          expectedYesNo: "yes",
          rejectionMessage:
            "A jelenlegi projektkeretünk sajnos nem teszi lehetővé a megadott bérsávon túli ajánlatot.",
        }),
      },
      {
        label: "+ Konkrét szakmai kérdés",
        create: () => ({
          id: makeQuestionId(),
          question: "Milyen hasonló projekten dolgoztál utoljára, és pontosan mi volt benne a te szereped?",
          type: "short_text",
          required: true,
          isDealbreaker: false,
        }),
      },
    ];
  }

  return [
    {
      label: "+ Office presence (days/week)",
      create: () => ({
        id: makeQuestionId(),
        question: "How many days per week can you work on-site from the office?",
        type: "min_number",
        required: true,
        isDealbreaker: true,
        minValue: 4,
        unit: "days/week",
        rejectionMessage:
          "This role requires at least 4 on-site office days per week for team collaboration.",
      }),
    },
    {
      label: "+ Work authorization",
      create: () => ({
        id: makeQuestionId(),
        question: "Do you hold valid work authorization for this country / the EU?",
        type: "yes_no",
        required: true,
        isDealbreaker: true,
        expectedYesNo: "yes",
        rejectionMessage:
          "Valid local or EU work authorization is required for this position.",
      }),
    },
    {
      label: "+ Language proficiency",
      create: () => ({
        id: makeQuestionId(),
        question: "What is your working proficiency level in English?",
        type: "single_choice",
        required: true,
        isDealbreaker: true,
        options: ["A2", "B1", "B2", "C1/C2"],
        acceptedOptions: ["B2", "C1/C2"],
        rejectionMessage:
          "At least B2-level working English proficiency is required for daily collaboration in this role.",
      }),
    },
    {
      label: "+ Salary range alignment",
      create: () => ({
        id: makeQuestionId(),
        question: "Does your gross salary expectation fit within the published range for this role?",
        type: "yes_no",
        required: true,
        isDealbreaker: true,
        expectedYesNo: "yes",
        rejectionMessage:
          "Unfortunately our approved budget for this role cannot exceed the published salary range.",
      }),
    },
    {
      label: "+ Concrete experience question",
      create: () => ({
        id: makeQuestionId(),
        question: "What similar project did you work on most recently, and what was your exact responsibility?",
        type: "short_text",
        required: true,
        isDealbreaker: false,
      }),
    },
  ];
}

