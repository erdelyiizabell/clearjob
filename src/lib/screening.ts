export type ScreeningQuestionType = "yes_no" | "single_choice" | "min_number" | "short_text";

export interface ScreeningQuestion {
  id: string;
  question: string;
  type: ScreeningQuestionType;
  required: boolean;
  isDealbreaker: boolean;
  expectedYesNo?: "yes" | "no";
  options?: string[];
  acceptedOptions?: string[];
  minValue?: number;
  maxValue?: number;
  unit?: string;
  rejectionMessage?: string;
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

