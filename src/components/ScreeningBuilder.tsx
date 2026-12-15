import { Plus, Trash2, ShieldCheck, AlertCircle } from "lucide-react";
import { useLang } from "../i18n";
import type {
  BasicCriteriaState,
  LanguageLevel,
  LanguageRequirement,
  ScreeningQuestion,
} from "../lib/screening";

const PRESET_LANGUAGES: Array<{ en: string; hu: string; aliases: string[] }> = [
  { en: "English", hu: "Angol", aliases: ["english", "angol"] },
  { en: "German", hu: "Német", aliases: ["german", "német", "nemet"] },
  { en: "French", hu: "Francia", aliases: ["french", "francia"] },
  { en: "Spanish", hu: "Spanyol", aliases: ["spanish", "spanyol"] },
  { en: "Italian", hu: "Olasz", aliases: ["italian", "olasz"] },
];

const makeLanguageId = () => `lang-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

interface Props {
  basic: BasicCriteriaState;
  onBasicChange: (next: BasicCriteriaState) => void;
  customQuestions: ScreeningQuestion[];
  onCustomChange: (questions: ScreeningQuestion[]) => void;
  workMode: "Távmunka" | "Hibrid" | "Irodai";
  hasSalary: boolean;
}

const pillCls = (active: boolean) =>
  `rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
    active
      ? "bg-[#559477] text-white border-[#559477]"
      : "bg-white text-[#24332C] border-[#DCE6DD] hover:border-[#559477]"
  }`;

function ModeToggle({
  isDealbreaker,
  onChange,
}: {
  isDealbreaker: boolean;
  onChange: (v: boolean) => void;
}) {
  const { tr } = useLang();
  return (
    <div className="inline-flex rounded-lg border border-[#DCE6DD] bg-white p-0.5 text-[10px] font-bold shrink-0">
      <button
        type="button"
        onClick={() => onChange(true)}
        className={`rounded-md px-2 py-0.5 cursor-pointer transition ${
          isDealbreaker ? "bg-[#BE123C] text-white" : "text-[#5C6F65] hover:text-[#24332C]"
        }`}
      >
        {tr({ en: "Dealbreaker", hu: "Kizáró" })}
      </button>
      <button
        type="button"
        onClick={() => onChange(false)}
        className={`rounded-md px-2 py-0.5 cursor-pointer transition ${
          !isDealbreaker ? "bg-[#559477] text-white" : "text-[#5C6F65] hover:text-[#24332C]"
        }`}
      >
        {tr({ en: "Nice to have", hu: "Előny" })}
      </button>
    </div>
  );
}

export default function ScreeningBuilder({
  basic,
  onBasicChange,
  customQuestions,
  onCustomChange,
  workMode,
  hasSalary,
}: Props) {
  const { tr } = useLang();

  const patchBasic = (patch: Partial<BasicCriteriaState>) => {
    onBasicChange({ ...basic, ...patch });
  };

  const findPresetMatchIndex = (aliases: string[]) =>
    basic.languages.findIndex((item) => aliases.includes(item.language.trim().toLowerCase()));

  const togglePresetLanguage = (preset: (typeof PRESET_LANGUAGES)[number]) => {
    const idx = findPresetMatchIndex(preset.aliases);
    if (idx >= 0) {
      patchBasic({
        languages: basic.languages.filter((_, i) => i !== idx),
      });
      return;
    }
    if (basic.languages.length >= 5) return;
    patchBasic({
      languages: [
        ...basic.languages,
        {
          id: makeLanguageId(),
          language: tr({ en: preset.en, hu: preset.hu }),
          minLevel: "B2",
          isDealbreaker: true,
        },
      ],
    });
  };

  const addOtherLanguage = () => {
    if (basic.languages.length >= 5) return;
    patchBasic({
      languages: [
        ...basic.languages,
        {
          id: makeLanguageId(),
          language: "",
          minLevel: "B2",
          isDealbreaker: true,
        },
      ],
    });
  };

  const updateLanguageItem = (id: string, patch: Partial<LanguageRequirement>) => {
    patchBasic({
      languages: basic.languages.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const removeLanguageItem = (id: string) => {
    patchBasic({
      languages: basic.languages.filter((item) => item.id !== id),
    });
  };

  const addCustom = () => {
    if (customQuestions.length >= 3) return;
    onCustomChange([
      ...customQuestions,
      {
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        question: "",
        type: "yes_no",
        required: true,
        isDealbreaker: true,
        expectedYesNo: "yes",
        rejectionMessage: "",
      },
    ]);
  };

  const updateCustom = (id: string, patch: Partial<ScreeningQuestion>) => {
    onCustomChange(
      customQuestions.map((q) => {
        if (q.id !== id) return q;
        const next: ScreeningQuestion = { ...q, ...patch };
        if (next.type === "short_text") {
          next.isDealbreaker = false;
        }
        if (next.type === "yes_no" && !next.expectedYesNo) {
          next.expectedYesNo = "yes";
        }
        return next;
      })
    );
  };

  const removeCustom = (id: string) => {
    onCustomChange(customQuestions.filter((q) => q.id !== id));
  };

  return (
    <div className="space-y-4">
      {/* PART 1: QUICK BASIC REQUIREMENTS */}
      <div className="rounded-2xl bg-[#F2F5F0] p-4 border border-[#DCE6DD] space-y-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#24332C]">
            <ShieldCheck className="h-4 w-4 text-[#467F65]" />
            <span>
              {tr({
                en: "1. Basic requirements (click what matters — leave the rest off)",
                hu: "1. Gyors alapfeltételek (kapcsold be, ami számít — a többit hagyd kikapcsolva)",
              })}
            </span>
          </div>
          <p className="text-[11px] text-[#24332C]/70">
            {tr({
              en: "Dealbreakers block non-matching submissions upfront and send an instant polite explanation.",
              hu: "A kizáró feltételnél a jelentkező nem tudja beadni a pályázatot, és azonnali udvarias indoklást kap.",
            })}
          </p>
        </div>

        <div className="space-y-2.5">
          {/* 1. Experience */}
          <div className="rounded-xl bg-white p-3 border border-[#DCE6DD] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#24332C]">
                {tr({ en: "Relevant experience", hu: "Szakmai tapasztalat" })}
              </span>
              {basic.experienceEnabled && (
                <ModeToggle
                  isDealbreaker={basic.experienceDealbreaker}
                  onChange={(v) => patchBasic({ experienceDealbreaker: v })}
                />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => patchBasic({ experienceEnabled: false })}
                className={pillCls(!basic.experienceEnabled)}
              >
                {tr({ en: "Not required", hu: "Nem szükséges" })}
              </button>
              {[1, 2, 3, 5].map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => patchBasic({ experienceEnabled: true, experienceMinYears: y })}
                  className={pillCls(basic.experienceEnabled && basic.experienceMinYears === y)}
                >
                  {y}+ {tr({ en: "yrs", hu: "év" })}
                </button>
              ))}
              {basic.experienceEnabled && (
                <div className="inline-flex items-center gap-1 ml-1 text-[11px]">
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={basic.experienceMinYears}
                    onChange={(e) =>
                      patchBasic({ experienceMinYears: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="w-14 rounded-lg border border-[#DCE6DD] bg-[#F2F5F0] px-2 py-1 text-xs font-bold text-center"
                  />
                  <span className="text-[#5C6F65]">{tr({ en: "min yrs", hu: "év min." })}</span>
                </div>
              )}
            </div>
          </div>

          {/* 2. Languages (supports multiple) */}
          <div className="rounded-xl bg-white p-3 border border-[#DCE6DD] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#24332C]">
                {tr({ en: "Language requirements", hu: "Nyelvtudás" })}
              </span>
              {basic.languages.length > 0 && (
                <span className="rounded-full bg-[#E3EFE6] px-2.5 py-0.5 text-[10px] font-bold text-[#24332C]">
                  {tr({
                    en: `${basic.languages.length} selected`,
                    hu: `${basic.languages.length} nyelv megadva`,
                  })}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => patchBasic({ languages: [] })}
                className={pillCls(basic.languages.length === 0)}
              >
                {tr({ en: "Not required", hu: "Nem szükséges" })}
              </button>
              {PRESET_LANGUAGES.map((preset) => {
                const active = findPresetMatchIndex(preset.aliases) >= 0;
                return (
                  <button
                    key={preset.en}
                    type="button"
                    onClick={() => togglePresetLanguage(preset)}
                    className={pillCls(active)}
                  >
                    {tr({ en: preset.en, hu: preset.hu })}
                  </button>
                );
              })}
              {basic.languages.length < 5 && (
                <button
                  type="button"
                  onClick={addOtherLanguage}
                  className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[#559477]/60 bg-[#FAFBF9] hover:bg-[#E3EFE6]/60 px-2.5 py-1 text-[11px] font-bold text-[#467F65] transition cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>{tr({ en: "Other language", hu: "Másik nyelv" })}</span>
                </button>
              )}
            </div>

            {basic.languages.length > 0 && (
              <div className="space-y-2 pt-1">
                {basic.languages.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F2F5F0] p-2.5 border border-[#DCE6DD]"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-extrabold text-[#5C6F65] w-4">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        required
                        value={item.language}
                        onChange={(e) =>
                          updateLanguageItem(item.id, { language: e.target.value })
                        }
                        placeholder={tr({
                          en: "Language (e.g. Polish)",
                          hu: "Nyelv (pl. Lengyel, Román)",
                        })}
                        className="w-32 sm:w-36 rounded-lg border border-[#DCE6DD] bg-white px-2.5 py-1 text-xs font-medium text-[#24332C]"
                      />
                      {(["A2", "B1", "B2", "C1"] as LanguageLevel[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() =>
                            updateLanguageItem(item.id, { minLevel: lvl })
                          }
                          className={pillCls(item.minLevel === lvl)}
                        >
                          {lvl}+
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <ModeToggle
                        isDealbreaker={item.isDealbreaker}
                        onChange={(v) =>
                          updateLanguageItem(item.id, { isDealbreaker: v })
                        }
                      />
                      <button
                        type="button"
                        onClick={() => removeLanguageItem(item.id)}
                        className="rounded-lg p-1 text-[#BE123C]/70 hover:bg-[#FFE4E6] hover:text-[#BE123C] cursor-pointer"
                        title={tr({ en: "Remove language", hu: "Nyelv eltávolítása" })}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Office presence (if not fully remote) */}
          {workMode !== "Távmunka" && (
            <div className="rounded-xl bg-white p-3 border border-[#DCE6DD] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#24332C]">
                  {tr({ en: "On-site office days", hu: "Irodai jelenlét" })}
                </span>
                {basic.officeDaysEnabled && (
                  <ModeToggle
                    isDealbreaker={basic.officeDaysDealbreaker}
                    onChange={(v) => patchBasic({ officeDaysDealbreaker: v })}
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => patchBasic({ officeDaysEnabled: false })}
                  className={pillCls(!basic.officeDaysEnabled)}
                >
                  {tr({ en: "Not required", hu: "Nem szükséges" })}
                </button>
                {[1, 2, 3, 4, 5].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => patchBasic({ officeDaysEnabled: true, officeMinDays: d })}
                    className={pillCls(basic.officeDaysEnabled && basic.officeMinDays === d)}
                  >
                    {d} {tr({ en: "d/wk", hu: "nap/hét" })}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4. Driving license */}
          <div className="rounded-xl bg-white p-3 border border-[#DCE6DD] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#24332C]">
                {tr({ en: "Driving license", hu: "Jogosítvány" })}
              </span>
              {basic.licenseMode !== "none" && (
                <ModeToggle
                  isDealbreaker={basic.licenseDealbreaker}
                  onChange={(v) => patchBasic({ licenseDealbreaker: v })}
                />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => patchBasic({ licenseMode: "none" })}
                className={pillCls(basic.licenseMode === "none")}
              >
                {tr({ en: "Not required", hu: "Nem szükséges" })}
              </button>
              <button
                type="button"
                onClick={() => patchBasic({ licenseMode: "B" })}
                className={pillCls(basic.licenseMode === "B")}
              >
                {tr({ en: "Category B", hu: "B kategória" })}
              </button>
              <button
                type="button"
                onClick={() => patchBasic({ licenseMode: "other" })}
                className={pillCls(basic.licenseMode === "other")}
              >
                {tr({ en: "Other", hu: "Egyéb" })}
              </button>
              {basic.licenseMode === "other" && (
                <input
                  type="text"
                  value={basic.licenseOther}
                  onChange={(e) => patchBasic({ licenseOther: e.target.value })}
                  placeholder={tr({ en: "e.g. C, forklift", hu: "pl. C kategória, targonca" })}
                  className="w-40 rounded-lg border border-[#DCE6DD] bg-[#F2F5F0] px-2.5 py-1 text-xs"
                />
              )}
            </div>
          </div>

          {/* 5. Clean criminal record */}
          <div className="rounded-xl bg-white p-3 border border-[#DCE6DD] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#24332C]">
                {tr({ en: "Clean criminal record certificate", hu: "Erkölcsi bizonyítvány" })}
              </span>
              {basic.cleanRecordEnabled && (
                <ModeToggle
                  isDealbreaker={basic.cleanRecordDealbreaker}
                  onChange={(v) => patchBasic({ cleanRecordDealbreaker: v })}
                />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => patchBasic({ cleanRecordEnabled: false })}
                className={pillCls(!basic.cleanRecordEnabled)}
              >
                {tr({ en: "Not required", hu: "Nem szükséges" })}
              </button>
              <button
                type="button"
                onClick={() => patchBasic({ cleanRecordEnabled: true })}
                className={pillCls(basic.cleanRecordEnabled)}
              >
                {tr({ en: "Required", hu: "Szükséges" })}
              </button>
            </div>
          </div>

          {/* 6. Salary fit (only if salary is entered) */}
          {hasSalary && (
            <div className="rounded-xl bg-white p-3 border border-[#DCE6DD] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#24332C]">
                  {tr({ en: "Salary range fit", hu: "Bérsáv kompatibilitás" })}
                </span>
                {basic.salaryFitEnabled && (
                  <ModeToggle
                    isDealbreaker={basic.salaryFitDealbreaker}
                    onChange={(v) => patchBasic({ salaryFitDealbreaker: v })}
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => patchBasic({ salaryFitEnabled: false })}
                  className={pillCls(!basic.salaryFitEnabled)}
                >
                  {tr({ en: "Not checked", hu: "Nem kérdezzük" })}
                </button>
                <button
                  type="button"
                  onClick={() => patchBasic({ salaryFitEnabled: true })}
                  className={pillCls(basic.salaryFitEnabled)}
                >
                  {tr({ en: "Ask if expectation fits range", hu: "Kérdezzük rá, belefér-e a bérsávba" })}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* PART 2: UP TO 3 CUSTOM QUESTIONS */}
      <div className="rounded-2xl bg-[#F2F5F0] p-4 border border-[#DCE6DD] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-extrabold text-[#24332C]">
              {tr({
                en: `2. Custom questions (${customQuestions.length}/3 optional)`,
                hu: `2. Saját kérdések (${customQuestions.length}/3 opcionális)`,
              })}
            </div>
            <p className="text-[11px] text-[#24332C]/70">
              {tr({
                en: "Add up to 3 role-specific questions (Yes/No or a short text answer).",
                hu: "Adj hozzá legfeljebb 3 pozícióra szabott kérdést (Igen/Nem vagy rövid szöveges válasz).",
              })}
            </p>
          </div>
          {customQuestions.length < 3 && (
            <button
              type="button"
              onClick={addCustom}
              className="inline-flex items-center gap-1 rounded-lg bg-[#559477] hover:bg-[#467F65] px-3 py-1.5 text-[11px] font-bold text-white transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{tr({ en: "Add question", hu: "Kérdés hozzáadása" })}</span>
            </button>
          )}
        </div>

        {customQuestions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#DCE6DD] bg-white/70 p-3 text-center text-[11px] text-[#5C6F65]">
            {tr({
              en: "No custom questions yet. Click \"Add question\" if you'd like to ask something specific.",
              hu: "Még nincs saját kérdés. Kattints a „Kérdés hozzáadása” gombra, ha szeretnél egyedi kérdést feltenni.",
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            {customQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-xl bg-white p-3.5 border border-[#DCE6DD] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#E3EFE6]/60 px-2 py-0.5 text-[10px] font-extrabold text-[#24332C]">
                    {tr({ en: `Question ${idx + 1}`, hu: `${idx + 1}. kérdés` })}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-lg border border-[#DCE6DD] bg-[#F2F5F0] p-0.5 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => updateCustom(q.id, { type: "yes_no" })}
                        className={`rounded-md px-2 py-0.5 cursor-pointer ${
                          q.type === "yes_no" ? "bg-[#559477] text-white" : "text-[#5C6F65]"
                        }`}
                      >
                        {tr({ en: "Yes / No", hu: "Igen / Nem" })}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCustom(q.id, { type: "short_text", isDealbreaker: false })}
                        className={`rounded-md px-2 py-0.5 cursor-pointer ${
                          q.type === "short_text" ? "bg-[#559477] text-white" : "text-[#5C6F65]"
                        }`}
                      >
                        {tr({ en: "Short text", hu: "Rövid szöveg" })}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCustom(q.id)}
                      className="rounded-lg p-1 text-[#BE123C]/70 hover:bg-[#FFE4E6] hover:text-[#BE123C] cursor-pointer"
                      title={tr({ en: "Remove question", hu: "Kérdés törlése" })}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  required
                  value={q.question}
                  onChange={(e) => updateCustom(q.id, { question: e.target.value })}
                  placeholder={
                    q.type === "yes_no"
                      ? tr({
                          en: "e.g. Have you worked with SAP before?",
                          hu: "Pl. Dolgoztál már SAP rendszerrel?",
                        })
                      : tr({
                          en: "e.g. Briefly describe a similar project you led recently.",
                          hu: "Pl. Írd le röviden a legutóbbi hasonló projektedet.",
                        })
                  }
                  className="w-full rounded-lg border border-[#DCE6DD] bg-[#F2F5F0] px-3 py-1.5 text-xs font-medium text-[#24332C]"
                />

                {q.type === "short_text" ? (
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#467F65]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {tr({
                        en: "Text answers are always read by HR (never auto-rejected).",
                        hu: "A szöveges választ mindig ember olvassa el (soha nem zár ki automatikusan).",
                      })}
                    </span>
                  </p>
                ) : (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <ModeToggle
                        isDealbreaker={q.isDealbreaker}
                        onChange={(v) => updateCustom(q.id, { isDealbreaker: v })}
                      />
                      {q.isDealbreaker && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[#5C6F65] font-semibold">
                            {tr({ en: "Accepted:", hu: "Elfogadott:" })}
                          </span>
                          {(["yes", "no"] as const).map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => updateCustom(q.id, { expectedYesNo: val })}
                              className={pillCls((q.expectedYesNo ?? "yes") === val)}
                            >
                              {val === "yes" ? tr({ en: "Yes", hu: "Igen" }) : tr({ en: "No", hu: "Nem" })}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {q.isDealbreaker && (
                      <input
                        type="text"
                        value={q.rejectionMessage ?? ""}
                        onChange={(e) => updateCustom(q.id, { rejectionMessage: e.target.value })}
                        placeholder={tr({
                          en: "Optional polite rejection line if unmet...",
                          hu: "Opcionális udvarias elutasító mondat eltérés esetére...",
                        })}
                        className="w-full rounded-lg border border-[#DCE6DD] bg-[#F2F5F0] px-3 py-1 text-[11px]"
                      />
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
