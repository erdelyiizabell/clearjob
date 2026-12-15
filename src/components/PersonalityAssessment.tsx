import { useState } from "react";
import { Compass, RotateCcw, ShieldCheck } from "lucide-react";
import { useLang } from "../i18n";
import {
  DISGUISED_ITEMS,
  computePersonalityProfile,
  describePersonalityProfile,
  type PersonalityProfile,
} from "../lib/personality";

export function PersonalityProfileCard({
  profile,
  compact = false,
  onRetake,
}: {
  profile: PersonalityProfile;
  compact?: boolean;
  onRetake?: () => void;
}) {
  const { lang, tr } = useLang();
  const info = describePersonalityProfile(profile, lang);

  return (
    <div
      className={`rounded-2xl border border-[#DCE6DD] bg-[#F2F5F0] ${
        compact ? "p-4 space-y-3" : "p-6 space-y-5 bg-white shadow-xs"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[#467F65]" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#24332C]">
            {tr({
              en: "Leadership & communication style profile",
              hu: "Vezetői & kommunikációs munkastílus-profil",
            })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#E3EFE6] px-2.5 py-0.5 text-[10px] font-bold text-[#24332C]">
            {info.consistencyLabel}
          </span>
          {onRetake && (
            <button
              type="button"
              onClick={onRetake}
              className="inline-flex items-center gap-1 rounded-lg bg-[#F2F5F0] hover:bg-[#E3EFE6] px-2.5 py-1 text-[11px] font-bold text-[#24332C] transition cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{tr({ en: "Retake", hu: "Újrakitöltés" })}</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-white p-3.5 border border-[#DCE6DD] space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#467F65]">
            {tr({ en: "Leadership & ownership", hu: "Vezetői & felelősségi stílus" })}
          </div>
          <div className="text-sm font-extrabold text-[#24332C]">{info.leadershipTitle}</div>
          <p className="text-xs text-[#24332C]/80 leading-relaxed">{info.leadershipNote}</p>
        </div>

        <div className="rounded-xl bg-white p-3.5 border border-[#DCE6DD] space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#467F65]">
            {tr({ en: "Communication style", hu: "Kommunikációs stílus" })}
          </div>
          <div className="text-sm font-extrabold text-[#24332C]">{info.communicationTitle}</div>
          <p className="text-xs text-[#24332C]/80 leading-relaxed">{info.communicationNote}</p>
        </div>
      </div>

      {/* 4 bipolar work-style balance bars */}
      <div className="space-y-2.5 pt-1">
        {info.axesMeta.map((ax) => (
          <div key={ax.id} className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#24332C]/85">
              <span>{ax.leftLabel}</span>
              <span>{ax.rightLabel}</span>
            </div>
            <div className="relative h-2 rounded-full bg-[#DCE6DD]">
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full bg-[#559477] ring-2 ring-white shadow-xs transition-all"
                style={{ left: `${Math.min(96, Math.max(4, ax.score))}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-[#E3EFE6]/45 p-3 text-xs text-[#24332C]">
        <strong>{tr({ en: "Where they thrive:", hu: "Ahol igazán jól működik:" })}</strong>{" "}
        {info.thrivesIn}
      </div>

      <p className="text-[10px] text-[#5C6F65] leading-relaxed">{info.methodologyNote}</p>
    </div>
  );
}

export default function PersonalityAssessment({
  profile,
  onComplete,
}: {
  profile?: PersonalityProfile | null;
  onComplete: (p: PersonalityProfile) => void;
}) {
  const { lang, tr } = useLang();
  const [started, setStarted] = useState(false);
  const [retaking, setRetaking] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, 1 | 2 | 3 | 4>>({});

  if (profile && !retaking) {
    return (
      <PersonalityProfileCard
        profile={profile}
        onRetake={() => {
          setAnswers({});
          setStep(0);
          setRetaking(true);
          setStarted(true);
        }}
      />
    );
  }

  if (!started) {
    return (
      <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-xs border border-[#DCE6DD] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3EFE6] px-3 py-1 text-[11px] font-bold text-[#24332C]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#467F65]" />
              <span>
                {tr({
                  en: "Authentic work-style profile · ~3 min",
                  hu: "Hiteles munkastílus-teszt · ~3 perc",
                })}
              </span>
            </span>
            <h3 className="font-display text-xl font-extrabold text-[#24332C]">
              {tr({
                en: "Discover your real leadership & communication style",
                hu: "Vezetői és kommunikációs munkastílus-teszt",
              })}
            </h3>
            <p className="text-xs sm:text-sm text-[#5C6F65] max-w-2xl leading-relaxed">
              {tr({
                en: "No obvious right or wrong answers. Each of the 12 everyday work situations compares two equally valuable approaches — helping employers meet who you genuinely are instead of reading cliché cover letters.",
                hu: "Nincsenek jó vagy rossz válaszok. A 12 hétköznapi munkahelyi helyzetben két egyformán értékes hozzáállás közül választasz, így a munkáltató tényleg téged ismer meg a sablonok helyett.",
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStarted(true)}
            className="rounded-xl bg-[#559477] hover:bg-[#467F65] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow transition cursor-pointer shrink-0"
          >
            {tr({ en: "Start 12-situation check →", hu: "Teszt indítása (12 helyzet) →" })}
          </button>
        </div>
      </div>
    );
  }

  const item = DISGUISED_ITEMS[step];
  const currentVal = answers[item.id];
  const progressPct = Math.round(((step + 1) / DISGUISED_ITEMS.length) * 100);

  const pickAnswer = (val: 1 | 2 | 3 | 4) => {
    const next = { ...answers, [item.id]: val };
    setAnswers(next);
    if (step + 1 < DISGUISED_ITEMS.length) {
      setStep(step + 1);
    } else {
      const result = computePersonalityProfile(next);
      setRetaking(false);
      setStarted(false);
      onComplete(result);
    }
  };

  return (
    <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-xs border border-[#DCE6DD] space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#467F65]">
            {tr({
              en: `Situation ${step + 1} of ${DISGUISED_ITEMS.length}`,
              hu: `${step + 1} / ${DISGUISED_ITEMS.length}. helyzet`,
            })}
          </span>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-[#24332C] mt-0.5">
            {item.scenario[lang]}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setStarted(false);
            setRetaking(false);
          }}
          className="text-xs font-semibold text-[#5C6F65] hover:text-[#24332C] cursor-pointer shrink-0"
        >
          {tr({ en: "Cancel", hu: "Mégse" })}
        </button>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full rounded-full bg-[#F2F5F0] overflow-hidden">
        <div
          className="h-full rounded-full bg-[#559477] transition-all"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Side-by-side equally constructive options */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-[#F2F5F0] p-4 border border-[#DCE6DD] space-y-1.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#467F65]">
            {tr({ en: "Approach A", hu: "„A” hozzáállás" })}
          </div>
          <p className="text-xs sm:text-sm text-[#24332C] leading-relaxed">
            {item.optionA[lang]}
          </p>
        </div>

        <div className="rounded-2xl bg-[#F2F5F0] p-4 border border-[#DCE6DD] space-y-1.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#467F65]">
            {tr({ en: "Approach B", hu: "„B” hozzáállás" })}
          </div>
          <p className="text-xs sm:text-sm text-[#24332C] leading-relaxed">
            {item.optionB[lang]}
          </p>
        </div>
      </div>

      {/* Forced-choice 4-point selector */}
      <div className="space-y-2">
        <div className="text-[11px] font-bold text-[#5C6F65] text-center">
          {tr({
            en: "Which feels closer to how you naturally act?",
            hu: "Melyik áll közelebb ahhoz, ahogy általában reagálsz?",
          })}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              [1, tr({ en: "Clearly A", hu: "Egyértelműen A" })],
              [2, tr({ en: "Mostly A", hu: "Inkább A" })],
              [3, tr({ en: "Mostly B", hu: "Inkább B" })],
              [4, tr({ en: "Clearly B", hu: "Egyértelműen B" })],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => pickAnswer(val)}
              className={`rounded-xl border py-2.5 px-3 text-xs font-bold transition cursor-pointer ${
                currentVal === val
                  ? "bg-[#559477] text-white border-[#559477]"
                  : "bg-[#F2F5F0] text-[#24332C] border-[#DCE6DD] hover:bg-[#E3EFE6]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {step > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="text-xs font-bold text-[#467F65] hover:text-[#24332C] cursor-pointer"
          >
            ← {tr({ en: "Previous question", hu: "Előző kérdés" })}
          </button>
        </div>
      )}
    </div>
  );
}

