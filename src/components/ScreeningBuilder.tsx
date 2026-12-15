import { Plus, Trash2, ShieldCheck, AlertCircle } from "lucide-react";
import { useLang } from "../i18n";
import {
  getScreeningPresets,
  type ScreeningQuestion,
  type ScreeningQuestionType,
} from "../lib/screening";

interface Props {
  questions: ScreeningQuestion[];
  onChange: (questions: ScreeningQuestion[]) => void;
}

export default function ScreeningBuilder({ questions, onChange }: Props) {
  const { lang, tr } = useLang();
  const presets = getScreeningPresets(lang);

  const addQuestion = (q: ScreeningQuestion) => {
    onChange([...questions, q]);
  };

  const addCustom = () => {
    addQuestion({
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      question: "",
      type: "yes_no",
      required: true,
      isDealbreaker: true,
      expectedYesNo: "yes",
      rejectionMessage: "",
    });
  };

  const updateQuestion = (id: string, patch: Partial<ScreeningQuestion>) => {
    onChange(
      questions.map((q) => {
        if (q.id !== id) return q;
        const next: ScreeningQuestion = { ...q, ...patch };
        if (next.type === "short_text") {
          next.isDealbreaker = false;
        }
        if (next.type === "single_choice" && (!next.options || next.options.length === 0)) {
          next.options = ["A", "B", "C"];
          next.acceptedOptions = ["B", "C"];
        }
        if (next.type === "yes_no" && !next.expectedYesNo) {
          next.expectedYesNo = "yes";
        }
        return next;
      })
    );
  };

  const removeQuestion = (id: string) => {
    onChange(questions.filter((q) => q.id !== id));
  };

  const toggleAcceptedOption = (q: ScreeningQuestion, opt: string) => {
    const current = q.acceptedOptions ?? [];
    const exists = current.includes(opt);
    const next = exists ? current.filter((o) => o !== opt) : [...current, opt];
    updateQuestion(q.id, { acceptedOptions: next });
  };

  return (
    <div className="rounded-2xl bg-[#F3F6F4] p-4 border border-[#DCE7E2] space-y-3">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#1C352D]">
          <ShieldCheck className="h-4 w-4 text-[#4A7C6F]" />
          <span>
            {tr({
              en: "Unique concrete screening questions (replaces keyword CV filtering)",
              hu: "Egyedi, konkrét előszűrő kérdések (kulcsszavas CV-szűrés helyett)",
            })}
          </span>
        </div>
        <p className="text-[11px] text-[#1C352D]/75 leading-relaxed">
          {tr({
            en: "Candidates who do not meet a dealbreaker criterion cannot submit and receive an instant transparent notice — saving time and money for both sides. Only ask objective, job-related requirements.",
            hu: "Ha a jelölt nem felel meg egy kizáró feltételnek, nem is tudja beadni a jelentkezést, és azonnali transzparens értesítést kap — időt és pénzt spórolva mindkét félnek. Csak objektív, munkakörhöz kapcsolódó feltételeket adj meg.",
          })}
        </p>
      </div>

      {/* 1-click preset chips + Custom button */}
      <div className="flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => addQuestion(p.create())}
            className="rounded-lg bg-white hover:bg-[#D1E2DC] border border-[#DCE7E2] px-2.5 py-1 text-[11px] font-semibold text-[#1C352D] transition cursor-pointer"
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={addCustom}
          className="inline-flex items-center gap-1 rounded-lg bg-[#1C352D] hover:bg-[#4A7C6F] px-2.5 py-1 text-[11px] font-bold text-white transition cursor-pointer"
        >
          <Plus className="h-3 w-3" />
          <span>{tr({ en: "Custom question", hu: "Saját kérdés" })}</span>
        </button>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#DCE7E2] bg-white/70 p-3 text-center text-[11px] text-[#64748B]">
          {tr({
            en: "No screening questions added yet. Click a preset above or \"Custom question\" to define concrete requirements for this role.",
            hu: "Még nincs előszűrő kérdés. Kattints egy fenti sablonra vagy a „Saját kérdés” gombra ehhez a pozícióhoz.",
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-xl bg-white p-3.5 border border-[#DCE7E2] space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-md bg-[#D1E2DC]/60 px-2 py-0.5 text-[10px] font-extrabold text-[#1C352D]">
                  #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeQuestion(q.id)}
                  className="rounded-lg p-1 text-[#BE123C]/70 hover:bg-[#FFE4E6] hover:text-[#BE123C] cursor-pointer"
                  title={tr({ en: "Remove question", hu: "Kérdés törlése" })}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-12">
                <div className="sm:col-span-8">
                  <input
                    type="text"
                    required
                    value={q.question}
                    onChange={(e) => updateQuestion(q.id, { question: e.target.value })}
                    placeholder={tr({
                      en: "Enter the concrete question...",
                      hu: "Írd be a konkrét kérdést...",
                    })}
                    className="w-full rounded-lg border border-[#DCE7E2] bg-[#F3F6F4] px-3 py-1.5 text-xs font-medium text-[#1C352D]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <select
                    value={q.type}
                    onChange={(e) =>
                      updateQuestion(q.id, {
                        type: e.target.value as ScreeningQuestionType,
                      })
                    }
                    className="w-full rounded-lg border border-[#DCE7E2] bg-[#F3F6F4] px-2.5 py-1.5 text-xs font-semibold text-[#1C352D]"
                  >
                    <option value="yes_no">{tr({ en: "Yes / No", hu: "Igen / Nem" })}</option>
                    <option value="single_choice">{tr({ en: "Single choice", hu: "Választós" })}</option>
                    <option value="min_number">{tr({ en: "Number / minimum", hu: "Szám / minimum" })}</option>
                    <option value="short_text">{tr({ en: "Short open answer", hu: "Rövid szöveges válasz" })}</option>
                  </select>
                </div>
              </div>

              {/* Options & Dealbreaker controls */}
              <div className="flex flex-wrap items-center gap-4 text-[11px]">
                <label className="inline-flex items-center gap-1.5 font-semibold text-[#1C352D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={q.required}
                    onChange={(e) => updateQuestion(q.id, { required: e.target.checked })}
                    className="accent-[#1C352D]"
                  />
                  <span>{tr({ en: "Required", hu: "Kötelező kitölteni" })}</span>
                </label>

                {q.type === "short_text" ? (
                  <span className="inline-flex items-center gap-1 text-[#4A7C6F] font-semibold">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {tr({
                      en: "Open answers are always reviewed by a human (never auto-rejected).",
                      hu: "A szöveges választ mindig ember nézi át (soha nem zár ki automatikusan).",
                    })}
                  </span>
                ) : (
                  <label className="inline-flex items-center gap-1.5 font-bold text-[#BE123C] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={q.isDealbreaker}
                      onChange={(e) => updateQuestion(q.id, { isDealbreaker: e.target.checked })}
                      className="accent-[#BE123C]"
                    />
                    <span>
                      {tr({
                        en: "Dealbreaker (block & notify if unmet)",
                        hu: "Kizáró feltétel (eltérésnél tiltás + értesítés)",
                      })}
                    </span>
                  </label>
                )}
              </div>

              {/* Type-specific rule editors */}
              {q.type === "yes_no" && q.isDealbreaker && (
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="font-semibold text-[#64748B]">
                    {tr({ en: "Accepted answer:", hu: "Elfogadott válasz:" })}
                  </span>
                  {(["yes", "no"] as const).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateQuestion(q.id, { expectedYesNo: val })}
                      className={`rounded-lg px-2.5 py-1 font-bold border cursor-pointer ${
                        (q.expectedYesNo ?? "yes") === val
                          ? "bg-[#1C352D] text-white border-[#1C352D]"
                          : "bg-[#F3F6F4] text-[#1C352D] border-[#DCE7E2]"
                      }`}
                    >
                      {val === "yes" ? tr({ en: "Yes", hu: "Igen" }) : tr({ en: "No", hu: "Nem" })}
                    </button>
                  ))}
                </div>
              )}

              {q.type === "single_choice" && (
                <div className="space-y-2 text-[11px]">
                  <div>
                    <label className="block font-semibold text-[#64748B] mb-1">
                      {tr({
                        en: "Options (comma-separated):",
                        hu: "Opciók (vesszővel elválasztva):",
                      })}
                    </label>
                    <input
                      type="text"
                      value={(q.options ?? []).join(", ")}
                      onChange={(e) => {
                        const opts = e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);
                        const kept = (q.acceptedOptions ?? []).filter((a) => opts.includes(a));
                        updateQuestion(q.id, { options: opts, acceptedOptions: kept });
                      }}
                      className="w-full rounded-lg border border-[#DCE7E2] bg-[#F3F6F4] px-3 py-1.5 text-xs"
                    />
                  </div>
                  {q.isDealbreaker && (q.options?.length ?? 0) > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-[#64748B]">
                        {tr({ en: "Accepted options:", hu: "Elfogadott opciók:" })}
                      </span>
                      {(q.options ?? []).map((opt) => {
                        const active = (q.acceptedOptions ?? []).includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => toggleAcceptedOption(q, opt)}
                            className={`rounded-lg px-2.5 py-0.5 font-bold border cursor-pointer ${
                              active
                                ? "bg-[#15803D] text-white border-[#15803D]"
                                : "bg-[#F3F6F4] text-[#64748B] border-[#DCE7E2]"
                            }`}
                          >
                            {active ? "✓ " : ""}
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {q.type === "min_number" && (
                <div className="grid gap-2 sm:grid-cols-3 text-[11px]">
                  {q.isDealbreaker && (
                    <>
                      <div>
                        <label className="block font-semibold text-[#64748B] mb-0.5">
                          {tr({ en: "Min. required", hu: "Min. elfogadott" })}
                        </label>
                        <input
                          type="number"
                          value={q.minValue ?? ""}
                          onChange={(e) =>
                            updateQuestion(q.id, {
                              minValue: e.target.value === "" ? undefined : Number(e.target.value),
                            })
                          }
                          placeholder="4"
                          className="w-full rounded-lg border border-[#DCE7E2] bg-[#F3F6F4] px-2.5 py-1 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#64748B] mb-0.5">
                          {tr({ en: "Max. allowed (opt.)", hu: "Max. elfogadott (opc.)" })}
                        </label>
                        <input
                          type="number"
                          value={q.maxValue ?? ""}
                          onChange={(e) =>
                            updateQuestion(q.id, {
                              maxValue: e.target.value === "" ? undefined : Number(e.target.value),
                            })
                          }
                          className="w-full rounded-lg border border-[#DCE7E2] bg-[#F3F6F4] px-2.5 py-1 text-xs"
                        />
                      </div>
                    </>
                  )}
                  <div>
                    <label className="block font-semibold text-[#64748B] mb-0.5">
                      {tr({ en: "Unit (opt.)", hu: "Mértékegység (opc.)" })}
                    </label>
                    <input
                      type="text"
                      value={q.unit ?? ""}
                      onChange={(e) => updateQuestion(q.id, { unit: e.target.value })}
                      placeholder={tr({ en: "e.g. days/week", hu: "pl. nap/hét" })}
                      className="w-full rounded-lg border border-[#DCE7E2] bg-[#F3F6F4] px-2.5 py-1 text-xs"
                    />
                  </div>
                </div>
              )}

              {q.isDealbreaker && q.type !== "short_text" && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#64748B] mb-0.5">
                    {tr({
                      en: "Custom polite rejection reason shown if unmet (optional):",
                      hu: "Egyedi, kulturált elutasító indoklás eltérés esetére (opcionális):",
                    })}
                  </label>
                  <input
                    type="text"
                    value={q.rejectionMessage ?? ""}
                    onChange={(e) => updateQuestion(q.id, { rejectionMessage: e.target.value })}
                    placeholder={tr({
                      en: "Leave blank to auto-generate a clear explanation from the rule.",
                      hu: "Üresen hagyva a rendszer pontos, érthető indoklást generál a feltételből.",
                    })}
                    className="w-full rounded-lg border border-[#DCE7E2] bg-[#F3F6F4] px-3 py-1.5 text-xs"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

