const LS_KEY = "velvet.onboarding.v1";

export type OnboardingData = {
  completedAt: number;
  genres: string[];
  personalities: string[];
  genreOther?: string;
  personalityOther?: string;
};

export const GENRE_CHIPS = [
  "#현대물",
  "#로맨스판타지",
  "#오피스",
  "#학원·캠퍼스",
  "#미스터리·스릴러",
  "#일상·힐링",
  "#판타지/빙의",
  "#BL",
  "#GL",
  "#기타",
] as const;

export const PERSONALITY_CHIPS = [
  "#다정남",
  "#집착남",
  "#냉혈·무심남",
  "#능글남",
  "#연하직진남",
  "#후회남",
  "#유저바라기",
  "#기타",
] as const;

function load(): OnboardingData | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OnboardingData;
  } catch {
    return null;
  }
}

function save(data: OnboardingData): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

function clear(): void {
  try {
    localStorage.removeItem(LS_KEY);
  } catch {
    // ignore
  }
}

export const onboardingStore = { load, save, clear };
