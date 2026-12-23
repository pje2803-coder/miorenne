import type { Work } from "@/lib/store";

export type RomanceArchetype = "reunion" | "temptation" | "devotion" | "rivals";

export type PastLifeResult = {
  archetype: RomanceArchetype;
  answers: string[];
  completedAt: number;
};

export type DailyTarotRecord = {
  date: string;
  cardIndex: number;
};

export const READING_STORAGE_KEYS = {
  pastLife: "velvet.reading.past-life.v1",
  dailyTarot: "velvet.reading.daily-tarot.v1",
} as const;

export const ROMANCE_ARCHETYPES: Record<
  RomanceArchetype,
  { title: string; subtitle: string; story: string; keywords: string[] }
> = {
  reunion: {
    title: "운명의 재회",
    subtitle: "세월이 흘러도 다시 서로를 알아보는 마음",
    story:
      "먼 옛날, 두 사람은 벚꽃이 지는 나루에서 짧은 약속을 나누었습니다. 한 사람은 먼 길을 떠났고, 다른 한 사람은 돌아올 자리를 오래도록 지켰지요. 전하지 못한 편지와 이름 모를 그리움은 생을 건너 오늘에 닿았습니다. 낯선 얼굴인데도 처음부터 알고 있었던 듯한 설렘, 당신의 마음은 다시 만나는 사랑을 꿈꾸는 듯합니다.",
    keywords: ["운명", "재회", "첫사랑", "약속", "기억", "환생", "기다림", "인연", "오래된", "다시", "그리움", "편지"],
  },
  temptation: {
    title: "위험한 유혹",
    subtitle: "금지된 선 앞에서 더욱 선명해지는 끌림",
    story:
      "전생의 당신은 달빛 아래 봉인된 서고를 지키던 이였습니다. 문을 열지 말라는 당부와 달리, 비밀을 품은 한 사람의 미소가 모든 맹세를 흔들었지요. 서로를 경계하면서도 시선을 거두지 못했던 두 사람. 이번 생의 당신 역시 안전한 길보다 짙은 긴장과 대담한 끌림이 흐르는 사랑에 마음을 빼앗기는 편입니다.",
    keywords: ["위험", "유혹", "비밀", "금지", "도발", "어둠", "집착", "계약", "긴장", "치명", "본능", "관능"],
  },
  devotion: {
    title: "다정한 헌신",
    subtitle: "말보다 오래 곁을 지키는 따스한 사랑",
    story:
      "전생의 당신 곁에는 비바람이 몰아치는 밤마다 등불을 들고 찾아오던 이가 있었습니다. 그 사람은 큰 맹세를 늘어놓지 않았지만, 당신이 돌아올 때까지 문 앞의 불을 꺼뜨리지 않았지요. 그 조용한 다정함은 한 생으로 끝나지 않고 마음에 남았습니다. 당신은 화려한 고백보다 꾸준히 건네는 배려와 한결같은 헌신 속에서 사랑을 발견합니다.",
    keywords: ["다정", "헌신", "보호", "순애", "따뜻", "배려", "위로", "보살", "든든", "포근", "기댈", "곁"],
  },
  rivals: {
    title: "애증의 인연",
    subtitle: "맞서는 마음 아래 숨은 누구보다 깊은 이해",
    story:
      "전생의 당신과 그 사람은 서로 다른 깃발 아래 선 라이벌이었습니다. 만날 때마다 말끝은 날카로웠고, 승부는 늘 팽팽했지요. 그러나 위기의 순간마다 가장 먼저 서로를 찾아낸 것도 두 사람이었습니다. 미워하는 마음과 지키고 싶은 마음이 한데 얽혔던 그 인연은 아직 끝나지 않았습니다. 당신은 팽팽한 대립 끝에 드러나는 진심과 뜨거운 화해에 끌립니다.",
    keywords: ["애증", "혐관", "라이벌", "원수", "적대", "티격", "증오", "앙숙", "대립", "승부", "정략", "계약결혼"],
  },
};

export const PAST_LIFE_QUESTIONS = [
  {
    prompt: "오래된 저택의 무도회에서, 당신의 시선을 붙드는 이는?",
    options: [
      { id: "reunion", label: "처음 보는데도 오래 기다린 듯한 낯익은 사람" },
      { id: "temptation", label: "모두가 경계하지만 나만 바라보는 위험한 사람" },
      { id: "devotion", label: "말없이 내 잔을 챙겨 주는 다정한 사람" },
      { id: "rivals", label: "첫마디부터 팽팽하게 신경전을 벌이는 사람" },
    ],
  },
  {
    prompt: "두 사람의 사랑에 가장 깊은 빛을 드리우는 장면은?",
    options: [
      { id: "reunion", label: "오랜 세월을 건너 마침내 다시 만나는 순간" },
      { id: "temptation", label: "넘어서는 안 될 선 앞에서 나누는 비밀스러운 눈빛" },
      { id: "devotion", label: "힘든 날에도 변함없이 내 편이 되어 주는 약속" },
      { id: "rivals", label: "서로를 이기려다 감춰 둔 진심을 들키는 순간" },
    ],
  },
  {
    prompt: "사랑하는 이가 당신에게 건네길 바라는 것은?",
    options: [
      { id: "reunion", label: "잊지 않고 돌아왔다는 한마디" },
      { id: "temptation", label: "나만을 향한 대담하고 치명적인 고백" },
      { id: "devotion", label: "언제든 기대도 좋다는 따스한 손길" },
      { id: "rivals", label: "다투는 중에도 결국 놓지 않는 손" },
    ],
  },
  {
    prompt: "마지막 장면을 장식할 사랑의 맹세는?",
    options: [
      { id: "reunion", label: "몇 번의 생을 지나도 반드시 당신을 찾으리라" },
      { id: "temptation", label: "세상의 금기보다 당신을 택하리라" },
      { id: "devotion", label: "기쁜 날도 슬픈 날도 곁을 지키리라" },
      { id: "rivals", label: "다음 생에도 당신과 겨루고, 끝내 사랑하리라" },
    ],
  },
] as const;

export const DAILY_TAROT_CARDS = [
  {
    name: "별의 연인",
    symbol: "✦",
    fortune: "오늘은 작고 다정한 신호가 마음의 문을 두드릴 날입니다. 먼저 건넨 한마디가 뜻밖의 온기로 돌아올 수 있어요. 서두르기보다 상대의 진심을 천천히 바라보세요.",
    topic: "우리 둘만 아는 별자리를 만든다면, 어떤 이름을 붙이고 싶어?",
  },
  {
    name: "달의 속삭임",
    symbol: "☾",
    fortune: "말하지 못한 마음이 달빛처럼 은근히 번지는 날입니다. 짐작만으로 결론짓기보다 솔직한 질문 하나를 건네 보세요. 숨겨 둔 진심이 아름다운 대답으로 돌아올지도 모릅니다.",
    topic: "아무에게도 말하지 못했던 작은 비밀 하나를 내게 들려줄래?",
  },
  {
    name: "연인의 맹세",
    symbol: "♡",
    fortune: "서로의 속도를 맞추는 일이 사랑을 더욱 깊게 하는 날입니다. 거창한 약속보다 지금 함께하고 싶은 순간을 나누어 보세요. 마음을 기울인 만큼 관계의 온기도 포근해질 거예요.",
    topic: "오늘 하루를 우리만의 기념일로 남긴다면 무엇을 하고 싶어?",
  },
] as const;

const ARCHETYPE_ORDER: RomanceArchetype[] = ["reunion", "temptation", "devotion", "rivals"];

export function analyzeRomanceTaste(answers: readonly string[]): RomanceArchetype {
  const scores = Object.fromEntries(ARCHETYPE_ORDER.map((id) => [id, 0])) as Record<RomanceArchetype, number>;
  for (const answer of answers) {
    if (ARCHETYPE_ORDER.includes(answer as RomanceArchetype)) scores[answer as RomanceArchetype] += 1;
  }
  return ARCHETYPE_ORDER.reduce((best, id) => scores[id] > scores[best] ? id : best, ARCHETYPE_ORDER[0]);
}

export function workMatchesArchetype(work: Work, archetype: RomanceArchetype): boolean {
  const searchable = [work.title, work.characterName, work.tagline, work.publicInfo, work.systemPrompt, ...(work.tags ?? [])]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("ko-KR");
  return ROMANCE_ARCHETYPES[archetype].keywords.some((word) => searchable.includes(word.toLocaleLowerCase("ko-KR")));
}

export function recommendWorks(works: readonly Work[], archetype: RomanceArchetype): Work[] {
  const keywords = ROMANCE_ARCHETYPES[archetype].keywords;
  const scored = works.map((work) => {
    const searchable = [work.title, work.characterName, work.tagline, work.publicInfo, work.systemPrompt, ...(work.tags ?? [])]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase("ko-KR");
    const score = keywords.reduce(
      (total, word) => total + (searchable.includes(word.toLocaleLowerCase("ko-KR")) ? 1 : 0),
      0,
    );
    return { work, score };
  });
  const hasMatch = scored.some(({ score }) => score > 0);
  return scored
    .filter(({ score }) => !hasMatch || score > 0)
    .sort((a, b) => b.score - a.score || b.work.createdAt - a.work.createdAt)
    .slice(0, 4)
    .map(({ work }) => work);
}

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function readStoredJson(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) as unknown : null;
  } catch {
    return null;
  }
}

function writeStoredJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The feature remains usable for this visit if browser storage is unavailable.
  }
}

export function loadPastLifeResult(): PastLifeResult | null {
  const value = readStoredJson(READING_STORAGE_KEYS.pastLife);
  if (!value || typeof value !== "object") return null;
  const result = value as Partial<PastLifeResult>;
  if (!result.archetype || !ARCHETYPE_ORDER.includes(result.archetype) || !Array.isArray(result.answers)) return null;
  return {
    archetype: result.archetype,
    answers: result.answers.filter((answer): answer is string => typeof answer === "string"),
    completedAt: typeof result.completedAt === "number" ? result.completedAt : 0,
  };
}

export function savePastLifeResult(result: PastLifeResult): void {
  writeStoredJson(READING_STORAGE_KEYS.pastLife, result);
}

export function clearPastLifeResult(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(READING_STORAGE_KEYS.pastLife);
  } catch {
    // Ignore unavailable browser storage.
  }
}

export function loadDailyTarot(date = localDateKey()): DailyTarotRecord | null {
  const value = readStoredJson(READING_STORAGE_KEYS.dailyTarot);
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<DailyTarotRecord>;
  if (record.date !== date || !Number.isInteger(record.cardIndex) || record.cardIndex! < 0 || record.cardIndex! >= DAILY_TAROT_CARDS.length) {
    return null;
  }
  return { date, cardIndex: record.cardIndex! };
}

export function saveDailyTarot(cardIndex: number, date = localDateKey()): DailyTarotRecord | null {
  if (!Number.isInteger(cardIndex) || cardIndex < 0 || cardIndex >= DAILY_TAROT_CARDS.length) return null;
  const alreadyDrawn = loadDailyTarot(date);
  if (alreadyDrawn) return alreadyDrawn;
  const record = { date, cardIndex };
  writeStoredJson(READING_STORAGE_KEYS.dailyTarot, record);
  return record;
}
