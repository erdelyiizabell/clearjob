import { AlertTriangle, ShieldCheck } from "lucide-react";
import { useLang } from "../i18n";
import type { ScreeningAnswer, ScreeningQuestion } from "../lib/screening";

interface Props {
  questions: ScreeningQuestion[];
  answers: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  missingIds: string[];
  failedDealbreakers: ScreeningAnswer[];
  disabled?: boolean;
}

export default function ScreeningForm({
  questions,
  answers,
  onChange,
  missingIds,
  failedDealbreakers,
  disabled = false,
}: Props) {
  const { tr } = useLang();

  const setAnswer = (id: string, val: string) => {
    onChange({ ...answers, [id]: val });
  };

  return (
    <div className="rounded-2xl bg-[#D1E2DC]/45 border border-[#4A7C6F]/40 p-4 space-y-3.5">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1C352D]">
            <ShieldCheck className="h-4 w-4 text-[#4A7C6F]" />
            <span>
              {tr({
                en: "Concrete role screening questions",
                hu: "Konkrét pozíció-specifikus előszűrő kérdések",
              })}
            </span>
          </div>
          <span className="rounded-full bg-[#1C352D] px-2.5 py-0.5 text-[10px] font-bold text-[#D1E2DC]">
            {tr({ en: "No keyword CV rejection", hu: "Nincs kulcsszavas CV-kiszórás" })}
          </span>
        </div>
        <p className="text-xs text-[#1C352D]/80">
          {tr({
            en: "Evaluated strictly on your concrete answers below. If a mandatory criterion isn't met, you get instant transparent feedback without wasting time.",
            hu: "Kizárólag az alábbi konkrét válaszaid alapján történik az előszűrés. Ha egy kötelező feltétel eltér, azonnali, őszinte visszajelzést kapsz, hogy senki ne veszítsen időt.",
          })}
        </p>
      </div>

      <div className="space-y-3">
        {questions.map((q, idx) => {
          const val = answers[q.id] ?? "";
          const isMissing = missingIds.includes(q.id);
          const isFailed = failedDealbreakers.some((f) => f.questionId === q.id);

          return (
            <div
              key={q.id}
              className={`rounded-xl bg-white p-3.5 border space-y-2 transition ${
                isFailed || isMissing
                  ? "border-[#BE123C] ring-1 ring-[#BE123C]/25"
                  : "border-[#DCE7E2]"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <label className="text-xs font-bold text-[#1C352D]">
                  {idx + 1}. {q.question}
                  {q.required && <span className="text-[#BE123C]"> *</span>}
                </label>
                {q.isDealbreaker && q.type !== "short_text" ? (
                  <span className="shrink-0 rounded-full bg-[#B45309]/12 px-2 py-0.5 text-[10px] font-bold text-[#B45309]">
                    {tr({ en: "Required criterion", hu: "Kötelező feltétel" })}
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-[#D1E2DC]/70 px-2 py-0.5 text-[10px] font-bold text-[#1C352D]">
                    {tr({ en: "Open question for HR", hu: "Szakmai kérdés HR-nek" })}
                  </span>
                )}
              </div>

              {q.type === "yes_no" && (
                <div className="flex gap-2">
                  {(["yes", "no"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={disabled}
                      onClick={() => setAnswer(q.id, opt)}
                      className={`flex-1 rounded-xl border py-2 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                        val === opt
                          ? "bg-[#1C352D] text-white border-[#1C352D]"
                          : "bg-[#F3F6F4] text-[#1C352D] border-[#DCE7E2] hover:border-[#4A7C6F]"
                      }`}
                    >
                      {opt === "yes" ? tr({ en: "Yes", hu: "Igen" }) : tr({ en: "No", hu: "Nem" })}
                    </button>
                  ))}
                </div>
              )}

              {q.type === "single_choice" && (
                <div className="flex flex-wrap gap-2">
                  {(q.options ?? []).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={disabled}
                      onClick={() => setAnswer(q.id, opt)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                        val === opt
                          ? "bg-[#1C352D] text-white border-[#1C352D]"
                          : "bg-[#F3F6F4] text-[#1C352D] border-[#DCE7E2] hover:border-[#4A7C6F]"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}

              {q.type === "min_number" && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    disabled={disabled}
                    value={val}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    placeholder={tr({ en: "Enter a number...", hu: "Adj meg egy számot..." })}
                    className="w-36 rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] px-3 py-2 text-xs font-semibold text-[#1C352D]"
                  />
                  {q.unit && (
                    <span className="text-xs font-semibold text-[#4A7C6F]">{q.unit}</span>
                  )}
                </div>
              )}

              {q.type === "short_text" && (
                <textarea
                  rows={2}
                  disabled={disabled}
                  value={val}
                  onChange={(e) => setAnswer(q.id, e.target.value)}
                  placeholder={tr({
                    en: "Write a brief, concrete answer for the HR team...",
                    hu: "Írj rövid, konkrét választ a HR számára...",
                  })}
                  className="w-full rounded-xl border border-[#DCE7E2] bg-[#F3F6F4] p-2.5 text-xs text-[#1C352D]"
                />
              )}

              {isMissing && (
                <p className="text-[11px] font-semibold text-[#BE123C]">
                  {tr({
                    en: "Please answer this required question.",
                    hu: "Kérjük, válaszolj erre a kötelező kérdésre.",
                  })}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {failedDealbreakers.length > 0 && (
        <div className="rounded-xl border border-[#FDA4AF] bg-[#FFF1F2] p-4 space-y-2 text-xs text-[#BE123C]">
          <div className="flex items-center gap-2 font-extrabold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {tr({
                en: "Application blocked — unmet mandatory criterion",
                hu: "A jelentkezés nem adható be — eltérő kötelező feltétel",
              })}
            </span>
          </div>
          <ul className="space-y-1.5 pl-1">
            {failedDealbreakers.map((f) => (
              <li key={f.questionId} className="rounded-lg bg-white/80 p-2.5 border border-[#FDA4AF]/60">
                <div className="font-bold text-[#1C352D]">{f.question}</div>
                <div className="text-[11px] text-[#64748B] mt-0.5">
                  {tr({ en: "Your answer:", hu: "A válaszod:" })} <strong>{f.displayAnswer}</strong>
                </div>
                {f.failureReason && (
                  <div className="text-[11px] font-semibold text-[#BE123C] mt-1">
                    {f.failureReason}
                  </div>
                )}
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-[#1C352D]/85 leading-relaxed pt-1">
            {tr({
              en: "We sent this feedback to your notifications and email, and did not submit your application so neither side loses time. If your circumstances allow adjusting an answer (for example office days), you can update it above and try again.",
              hu: "Erről azonnali értesítést és e-mailt is küldtünk, és nem továbbítottuk a jelentkezést, így egyik fél sem veszít időt. Ha a helyzeted megengedi (például vállalni tudod a kért irodai napokat), feljebb módosíthatod a válaszod és újra próbálkozhatsz.",
            })}
          </p>
        </div>
      )}
    </div>
  );
}

