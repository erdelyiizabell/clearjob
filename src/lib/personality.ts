export type PersonalityAxisId = "ownership" | "decision" | "candor" | "rhythm";

export interface DisguisedItem {
  id: string;
  axis: PersonalityAxisId;
  highPole: "A" | "B";
  scenario: { en: string; hu: string };
  optionA: { en: string; hu: string };
  optionB: { en: string; hu: string };
}

export interface PersonalityProfile {
  completedAt: string;
  axes: Record<PersonalityAxisId, number>;
  consistency: "high" | "balanced" | "varied";
  rawAnswers: Record<string, 1 | 2 | 3 | 4>;
}

/**
 * 12 ipsative forced-choice workplace dilemmas (interleaved across 4 axes).
 * Every pair pits two equally positive, mature workplace behaviors against each other
 * so social-desirability faking cannot find an obvious "correct" answer.
 */
export const DISGUISED_ITEMS: DisguisedItem[] = [
  {
    id: "p1",
    axis: "ownership",
    highPole: "B",
    scenario: {
      en: "A cross-team project starts drifting because nobody clearly owns the schedule yet. What feels more natural to you?",
      hu: "Egy több csapatot érintő projekt kezd kicsúszni az időből, mert még nincs egyértelmű gazdája. Mi jön belőled természetesebben?",
    },
    optionA: {
      en: "I focus on delivering my own specialist part to the highest quality so at least my piece is rock-solid.",
      hu: "A saját szakterületem részét teszem rendbe hibátlanul, hogy legalább az én területem stabil alap legyen.",
    },
    optionB: {
      en: "I step in to map out who does what, call a short alignment check, and pull the threads together.",
      hu: "Összefogom a szálakat, tisztázom a felelősségi köröket, és összehívok egy gyors egyeztetést.",
    },
  },
  {
    id: "p2",
    axis: "candor",
    highPole: "A",
    scenario: {
      en: "A teammate presents a plan you've put thought into reviewing, and you spot a major practical flaw.",
      hu: "Egy kolléga bemutat egy sokat kidolgozott tervet, de észreveszel benne egy komoly szakmai buktatót.",
    },
    optionA: {
      en: "I name the flaw directly and plainly right away, because clarity early on saves everyone rework later.",
      hu: "Rögtön, egyenesen kimondom a buktatót, mert a korai tisztánlátás mindenkinek spórol egy későbbi újratervezést.",
    },
    optionB: {
      en: "I first acknowledge what works well in the plan, then gently frame the weak spot as an open question.",
      hu: "Először elismerem, ami jól átgondolt benne, és tapintatosan, kérdés formájában vetem fel a gyenge pontot.",
    },
  },
  {
    id: "p3",
    axis: "decision",
    highPole: "B",
    scenario: {
      en: "Two experienced colleagues strongly disagree on how to solve an urgent client issue, and the deadline is tomorrow.",
      hu: "Két tapasztalt kolléga teljesen máshogy oldana meg egy sürgős ügyfélproblémát, a határidő pedig holnap van.",
    },
    optionA: {
      en: "I spend time facilitating both sides until we reach a shared compromise everyone genuinely backs.",
      hu: "Időt szánok rá, hogy közelítsem a két nézőpontot egy olyan közös megoldásig, amit mindketten magukénak éreznek.",
    },
    optionB: {
      en: "I hear both arguments briefly, make a clear call on one direction, and take full responsibility for it.",
      hu: "Röviden meghallgatom mindkét érvet, határozottan döntök egy irány mellett, és vállalom érte a felelősséget.",
    },
  },
  {
    id: "p4",
    axis: "rhythm",
    highPole: "A",
    scenario: {
      en: "You need to kick off a new initiative with three people from different departments.",
      hu: "Egy új feladatot kell elindítanod három másik területről érkező kollégával közösen.",
    },
    optionA: {
      en: "I prefer hopping on a quick live call first to bounce ideas around together and build momentum.",
      hu: "Inkább egy rövid élő beszélgetéssel kezdek, ahol gyorsan ötletelünk és megvan a közös lendület.",
    },
    optionB: {
      en: "I prefer writing a clear one-page brief first so everyone can think it through calmly before meeting.",
      hu: "Előbb írok egy átlátható egyoldalas összefoglalót, hogy mindenki nyugodtan átgondolhassa a találkozó előtt.",
    },
  },
  {
    id: "p5",
    axis: "ownership",
    highPole: "A",
    scenario: {
      en: "Thinking back on the best workdays of your career, what gave you the deepest satisfaction?",
      hu: "Visszagondolva a legjobb munkanapjaidra, melyik helyzet adott mélyebb elégedettséget?",
    },
    optionA: {
      en: "Seeing a small team grow in confidence and deliver together because I helped clear blockers and guide them.",
      hu: "Látni, ahogy egy csapat magabiztosabbá válik és közösen ér el sikert, mert segítettem összefogni és támogatni őket.",
    },
    optionB: {
      en: "Diving deeply into a complex craft problem on my own and producing a solution I'm truly proud of.",
      hu: "Elmélyedni egy összetett szakmai feladatban, és letenni az asztalra egy olyan munkát, amire igazán büszke vagyok.",
    },
  },
  {
    id: "p6",
    axis: "candor",
    highPole: "B",
    scenario: {
      en: "A colleague has missed two minor internal deadlines in a row, subtly slowing down your work.",
      hu: "Egy kolléga egymás után kétszer is csúszott egy kisebb belső határidővel, ami már a te munkádat is lassítja.",
    },
    optionA: {
      en: "I check in warmly about their workload first and softly ask if anything is getting in the way.",
      hu: "Először érdeklődve rákérdezek, hogyan bírja a terhelést, és finoman puhatolózom, miben tudunk igazítani.",
    },
    optionB: {
      en: "I tell them plainly what the delay caused on my end and ask directly for a realistic new date.",
      hu: "Nyíltan elmondom, nálam mit okozott a csúszás, és egyenesen kérek tőle egy tartható új dátumot.",
    },
  },
  {
    id: "p7",
    axis: "decision",
    highPole: "A",
    scenario: {
      en: "You're delegating an important task to a capable colleague who handles things differently than you would.",
      hu: "Átadsz egy fontos feladatot egy rátermett kollégának, aki láthatóan más módszerrel áll neki, mint te.",
    },
    optionA: {
      en: "I set the goal, timeline, and quality bar clearly so execution stays predictable and aligned.",
      hu: "Világosan rögzítem a célt, a határidőt és a minőségi elvárást, hogy kiszámítható legyen a végeredmény.",
    },
    optionB: {
      en: "I share the outcome we need and leave room for them to find their own way, coaching only if asked.",
      hu: "Elmondom a kívánt végeredményt, és hagyom, hogy a saját útján oldja meg — csak akkor segítek be, ha kéri.",
    },
  },
  {
    id: "p8",
    axis: "rhythm",
    highPole: "B",
    scenario: {
      en: "During a tense meeting, an unexpected problem comes up that changes the original agenda.",
      hu: "Egy feszült megbeszélés közben váratlanul felmerül egy új probléma, ami borítja az eredeti napirendet.",
    },
    optionA: {
      en: "I like tackling it right there in the room while everyone is present and energy is high.",
      hu: "Szeretem ott helyben, élőben kibeszélni és továbbgördíteni, amíg mindenki ott van.",
    },
    optionB: {
      en: "I note it down cleanly, finish the scheduled points, and share a structured follow-up plan afterward.",
      hu: "Feljegyzem pontosan, lezárjuk a tervezett témákat, majd átgondolva küldök rá egy strukturált tervet.",
    },
  },
  {
    id: "p9",
    axis: "ownership",
    highPole: "B",
    scenario: {
      en: "Imagine you're offered two equally well-paid next steps in the same company.",
      hu: "Képzeld el, hogy ugyanannál a cégnél két egyformán jól fizető továbblépés közül választhatsz.",
    },
    optionA: {
      en: "Becoming the go-to senior expert people rely on for the toughest technical or craft challenges.",
      hu: "Te legyél a legmélyebb szaktudású kulcsember, akihez a legnehezebb szakmai kérdésekkel fordulnak.",
    },
    optionB: {
      en: "Stepping up to lead a small group, shaping priorities, and helping others grow into their roles.",
      hu: "Egy kisebb csapat vezetése, ahol te alakítod a prioritásokat és támogatod a többiek fejlődését.",
    },
  },
  {
    id: "p10",
    axis: "candor",
    highPole: "A",
    scenario: {
      en: "When giving feedback after an interview, presentation, or deliverable, which feels closer to your style?",
      hu: "Amikor visszajelzést adsz egy prezentáció vagy leadott munka után, melyik áll közelebb hozzád?",
    },
    optionA: {
      en: "Candid and unfiltered — people trust me because they always know exactly where they stand with me.",
      hu: "Egyenes és sallangmentes — azért bíznak bennem, mert velem mindig pontosan tudják, hányadán állnak.",
    },
    optionB: {
      en: "Careful and encouraging — I pay close attention to tone and timing so feedback never deflates motivation.",
      hu: "Körültekintő és támogató — figyelek a hangnemre és az időzítésre, hogy a kritika ne vegye el a kedvet.",
    },
  },
  {
    id: "p11",
    axis: "decision",
    highPole: "B",
    scenario: {
      en: "A new junior team member asks for guidance on a task they've never done before.",
      hu: "Egy új, juniorabb csapattag tanácsot kér egy olyan feladatban, amilyet még sosem csinált.",
    },
    optionA: {
      en: "I ask guiding questions first so they arrive at their own solution and build confidence.",
      hu: "Rávezető kérdésekkel segítek neki, hogy ő maga jöjjön rá a megoldásra és erősödjön az önbizalma.",
    },
    optionB: {
      en: "I walk them through the concrete steps I know work best so they can move fast without getting stuck.",
      hu: "Megmutatom neki a bevált konkrét lépéseket, hogy gyorsan és magabiztosan haladhasson elakadás nélkül.",
    },
  },
  {
    id: "p12",
    axis: "rhythm",
    highPole: "A",
    scenario: {
      en: "How do you usually process complex information and do your best thinking at work?",
      hu: "Hogyan dolgozol fel összetett helyzeteket, és mikor jönnek a legjobb ötleteid?",
    },
    optionA: {
      en: "By talking things out with a colleague — thinking aloud sharpens my ideas quickly.",
      hu: "Közös beszélgetés közben — ha hangosan gondolkodhatok mással, gyorsan összeáll a kép.",
    },
    optionB: {
      en: "In quiet focus first — reading, sketching, or writing my thoughts down before discussing them.",
      hu: "Előbb csendes elmélyülésben — átolvasom, lejegyzetem a gondolataimat, mielőtt másokkal megvitatom.",
    },
  },
];

export function computePersonalityProfile(
  rawAnswers: Record<string, 1 | 2 | 3 | 4>
): PersonalityProfile {
  const buckets: Record<PersonalityAxisId, number[]> = {
    ownership: [],
    decision: [],
    candor: [],
    rhythm: [],
  };

  for (const item of DISGUISED_ITEMS) {
    const raw = rawAnswers[item.id] ?? 2;
    const score =
      item.highPole === "B" ? ((raw - 1) / 3) * 100 : ((4 - raw) / 3) * 100;
    buckets[item.axis].push(score);
  }

  const avg = (arr: number[]) =>
    arr.length === 0 ? 50 : Math.round(arr.reduce((s, n) => s + n, 0) / arr.length);

  const axes: Record<PersonalityAxisId, number> = {
    ownership: avg(buckets.ownership),
    decision: avg(buckets.decision),
    candor: avg(buckets.candor),
    rhythm: avg(buckets.rhythm),
  };

  // Internal consistency check (spread within each axis + mechanical straight-lining check)
  const spreads = (Object.values(buckets) as number[][]).map((arr) =>
    arr.length > 0 ? Math.max(...arr) - Math.min(...arr) : 0
  );
  const avgSpread = spreads.reduce((s, n) => s + n, 0) / spreads.length;

  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const item of DISGUISED_ITEMS) {
    const v = rawAnswers[item.id];
    if (v) counts[v] = (counts[v] ?? 0) + 1;
  }
  const maxSameButton = Math.max(...Object.values(counts));

  const consistency: PersonalityProfile["consistency"] =
    maxSameButton >= 10 || avgSpread > 58
      ? "varied"
      : avgSpread <= 36
        ? "high"
        : "balanced";

  return {
    completedAt: new Date().toISOString(),
    axes,
    consistency,
    rawAnswers,
  };
}

export function describePersonalityProfile(
  profile: PersonalityProfile,
  lang: "en" | "hu"
) {
  const { ownership, decision, candor, rhythm } = profile.axes;

  let leadershipTitle = "";
  let leadershipNote = "";
  if (ownership >= 55 && decision >= 55) {
    leadershipTitle =
      lang === "hu" ? "Irányító csapatvezető" : "Decisive Team Leader";
    leadershipNote =
      lang === "hu"
        ? "Természetesen vállal felelősséget emberekért és irányokért; gyorsan döntést hoz, amikor egy projektnek lendület és egyértelmű keretek kellenek."
        : "Naturally steps up to own outcomes and guide people, making clear calls when momentum and structure matter.";
  } else if (ownership >= 55 && decision < 55) {
    leadershipTitle =
      lang === "hu" ? "Támogató, bevonó vezető" : "Coaching & Empowering Leader";
    leadershipNote =
      lang === "hu"
        ? "Szívesen fogja össze a csapatot, miközben bevonással, rávezető kérdésekkel és bizalommal segíti mások önállóságát."
        : "Enjoys bringing teams together while building autonomy through coaching, listening, and shared ownership.";
  } else if (ownership < 55 && decision >= 55) {
    leadershipTitle =
      lang === "hu" ? "Céltudatos, önálló szakértő" : "Focused & Self-Directed Specialist";
    leadershipNote =
      lang === "hu"
        ? "Saját szakterületén érzi magát otthon; világos elvárásokkal, határozott tempóban szállítja a minőségi eredményt."
        : "Thrives in deep specialist work with clear standards, moving independently at a decisive pace.";
  } else {
    leadershipTitle =
      lang === "hu" ? "Együttműködő szakmai alkotó" : "Collaborative Craft Specialist";
    leadershipNote =
      lang === "hu"
        ? "Elsősorban elmélyült szakmai munkában teljesedik ki, miközben nyitottan, partnerként működik együtt a csapattal."
        : "Does their best work in focused craft execution while partnering calmly and collaboratively with teammates.";
  }

  let communicationTitle = "";
  let communicationNote = "";
  if (candor >= 55 && rhythm >= 55) {
    communicationTitle =
      lang === "hu" ? "Egyenes, gyors egyeztető" : "Direct & Live Problem-Solver";
    communicationNote =
      lang === "hu"
        ? "Közvetlenül, sallangmentesen fogalmaz, és a felmerülő kérdéseket szívesen oldja meg gyors élő egyeztetéssel."
        : "Communicates plainly without guesswork and prefers sorting things out quickly in live conversation.";
  } else if (candor >= 55 && rhythm < 55) {
    communicationTitle =
      lang === "hu" ? "Tárgyilagos, strukturált kommunikátor" : "Clear & Structured Communicator";
    communicationNote =
      lang === "hu"
        ? "Őszintén, tényszerűen mond véleményt, de előtte átgondolja és szívesen rögzíti írásban a lényeget."
        : "Gives honest, grounded feedback while preferring thoughtful preparation and clear written structure.";
  } else if (candor < 55 && rhythm >= 55) {
    communicationTitle =
      lang === "hu" ? "Empatikus, kapcsolódó közvetítő" : "Empathetic Bridge-Builder";
    communicationNote =
      lang === "hu"
        ? "Élő beszélgetésben könnyen teremt bizalmat, figyel a hangnemre és arra, hogy minden nézőpont teret kapjon."
        : "Builds rapport naturally in conversation, tuning into tone and keeping collaboration constructive.";
  } else {
    communicationTitle =
      lang === "hu" ? "Megfontolt, tapintatos hallgató" : "Thoughtful & Diplomatic Listener";
    communicationNote =
      lang === "hu"
        ? "Előbb figyel és átgondolja a helyzetet, majd tapintatosan, jól felépített módon osztja meg a meglátásait."
        : "Listens deeply and organizes thoughts calmly before sharing feedback with care and tact.";
  }

  const thrivesIn =
    lang === "hu"
      ? `${ownership >= 55 ? "Olyan környezetben érzi jól magát, ahol koordinálhat és felelősséget vállalhat másokért is" : "Olyan munkakörben adja a legtöbbet, ahol elmélyült szakmai autonómiát kap"}, ${
          rhythm >= 55
            ? "és sokat segít a gyors, élő csapatkommunikáció."
            : "és van csendes, fókuszált ideje a felkészülésre."
        }`
      : `${ownership >= 55 ? "Thrives where they can shape direction and support teammates" : "Gives their best in roles with deep specialist autonomy"}, ${
          rhythm >= 55
            ? "supported by lively, real-time team dialogue."
            : "with quiet focus time and clear written alignment."
        }`;

  const axesMeta: Array<{
    id: PersonalityAxisId;
    leftLabel: string;
    rightLabel: string;
    score: number;
  }> = [
    {
      id: "ownership",
      leftLabel: lang === "hu" ? "Szakmai elmélyülés" : "Specialist depth",
      rightLabel: lang === "hu" ? "Csapatvezetés" : "Leading teams",
      score: ownership,
    },
    {
      id: "decision",
      leftLabel: lang === "hu" ? "Támogató, bevonó" : "Coaching & consensus",
      rightLabel: lang === "hu" ? "Határozott, irányító" : "Decisive & directive",
      score: decision,
    },
    {
      id: "candor",
      leftLabel: lang === "hu" ? "Tapintatos, diplomata" : "Diplomatic & warm",
      rightLabel: lang === "hu" ? "Egyenes, szókimondó" : "Direct & candid",
      score: candor,
    },
    {
      id: "rhythm",
      leftLabel: lang === "hu" ? "Átgondolt, írásos" : "Reflective & written",
      rightLabel: lang === "hu" ? "Élő párbeszéd-központú" : "Live dialogue-first",
      score: rhythm,
    },
  ];

  const consistencyLabel =
    profile.consistency === "high"
      ? lang === "hu"
        ? "Magas válasz-konzisztencia"
        : "High response consistency"
      : profile.consistency === "balanced"
        ? lang === "hu"
          ? "Kiegyensúlyozott, helyzetfüggő profil"
          : "Balanced, context-adaptive profile"
        : lang === "hu"
          ? "Változatos válaszadás (helyzetfüggő)"
          : "Varied response pattern";

  const methodologyNote =
    lang === "hu"
      ? "Kényszerített választásos szituációs módszer (Lewin, Blake–Mouton és Thomas–Kilmann munkastílus-modelljeire építve). Tájékoztató beszélgetésindító — soha nem zár ki automatikusan."
      : "Ipsative forced-choice situational assessment (inspired by Lewin, Blake–Mouton & Thomas–Kilmann work-style frameworks). For human conversation — never used for automated rejection.";

  return {
    leadershipTitle,
    leadershipNote,
    communicationTitle,
    communicationNote,
    thrivesIn,
    axesMeta,
    consistencyLabel,
    methodologyNote,
  };
}

