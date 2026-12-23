export type ConversationStreak = { days: number; lastDate: string };

/** 기존 수동 기억보관소 스토리지 키 (하위 호환성 유지) */
export const MEMORY_STORAGE_KEY = "velvet.character-memory.v1";
export const STREAK_STORAGE_KEY = "velvet.character-streaks.v1";

/** 캐릭터별 자동 기억 스토리지 키: workId:characterName 기준으로 독립 저장 */
export const AUTO_CHAR_MEMORY_STORAGE_KEY = "velvet.character-auto-memory.v1";

/** 작품 공통 기억 스토리지 키: workId 기준으로 공유 사건/세계관 저장 */
export const AUTO_WORK_MEMORY_STORAGE_KEY = "velvet.work-auto-memory.v1";

/** 대화 요약 처리 포인터: 마지막으로 요약 성공한 메시지 ID 기록 */
export const MEMORY_TRACKER_STORAGE_KEY = "velvet.character-memory-tracker.v1";

/** 캐릭터별 자동 기억 구조 */
export interface CharacterAutoMemory {
  workId: string;
  characterName: string;
  relationshipStatus: string; // 현재 관계 (예: "서로 고백하고 연인이 된 상태")
  promises: string[];         // 유효한 약속 목록
  keyEvents: string[];        // 캐릭터와 단둘이 혹은 함께 겪은 중요 사건
  userPreferences: string[];  // 상대방이 알게 된 사용자의 취향/성향 (민감정보 제외)
  lastUpdated: number;
}

/** 작품 공통 자동 기억 구조 */
export interface WorkAutoMemory {
  workId: string;
  sharedEvents: string[];     // 세계관/작품 전체에 영향을 미친 공통 사건
  worldState: string;         // 현재 세계관 상황/배경 변화
  lastUpdated: number;
}

/** 요약 진행 추적 구조 */
export interface MemoryTracker {
  lastSummarizedMessageId: string | null;
  summarizedCount: number;
  lastRunTimestamp: number;
}

function readMap<T>(key: string): Record<string, T> {
  if (typeof localStorage === "undefined") return {};
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, T>)
      : {};
  } catch {
    return {};
  }
}

function writeMap<T>(key: string, map: Record<string, T>): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch (error) {
    console.error(`Failed to write to localStorage for key: ${key}`, error);
  }
}

function todayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dayDistance(previous: string, current: string): number {
  const parse = (value: string) => {
    const [year, month, day] = value.split("-").map(Number);
    return Date.UTC(year!, month! - 1, day!);
  };
  return Math.round((parse(current) - parse(previous)) / 86_400_000);
}

/** 캐릭터 식별 키 생성기 (workId + characterName) */
export function getCharacterMemoryKey(workId: string, characterName?: string): string {
  const char = (characterName ?? "").trim().toLowerCase();
  return char ? `${workId}::${char}` : workId;
}

/* =========================================================================
 * 1. 기존 수동 기억보관소 (기존 기능 100% 보존)
 * ========================================================================= */
export function getCharacterMemory(workId: string): string {
  return readMap<string>(MEMORY_STORAGE_KEY)[workId] ?? "";
}

export function saveCharacterMemory(workId: string, value: string): void {
  const memories = readMap<string>(MEMORY_STORAGE_KEY);
  memories[workId] = value;
  writeMap(MEMORY_STORAGE_KEY, memories);
}

/* =========================================================================
 * 2. 캐릭터별 자동 기억 (Character-Specific Auto Memory)
 * ========================================================================= */
export function getCharacterAutoMemory(workId: string, characterName?: string): CharacterAutoMemory | null {
  const key = getCharacterMemoryKey(workId, characterName);
  return readMap<CharacterAutoMemory>(AUTO_CHAR_MEMORY_STORAGE_KEY)[key] ?? null;
}

export function saveCharacterAutoMemory(workId: string, characterName: string, memory: CharacterAutoMemory): void {
  const key = getCharacterMemoryKey(workId, characterName);
  const map = readMap<CharacterAutoMemory>(AUTO_CHAR_MEMORY_STORAGE_KEY);
  map[key] = { ...memory, workId, characterName, lastUpdated: Date.now() };
  writeMap(AUTO_CHAR_MEMORY_STORAGE_KEY, map);
}

export function clearCharacterAutoMemory(workId: string, characterName?: string): void {
  const key = getCharacterMemoryKey(workId, characterName);
  const map = readMap<CharacterAutoMemory>(AUTO_CHAR_MEMORY_STORAGE_KEY);
  delete map[key];
  writeMap(AUTO_CHAR_MEMORY_STORAGE_KEY, map);
}

/* =========================================================================
 * 3. 작품 공통 자동 기억 (Work-Common Shared Memory)
 * ========================================================================= */
export function getWorkAutoMemory(workId: string): WorkAutoMemory | null {
  return readMap<WorkAutoMemory>(AUTO_WORK_MEMORY_STORAGE_KEY)[workId] ?? null;
}

export function saveWorkAutoMemory(workId: string, memory: WorkAutoMemory): void {
  const map = readMap<WorkAutoMemory>(AUTO_WORK_MEMORY_STORAGE_KEY);
  map[workId] = { ...memory, workId, lastUpdated: Date.now() };
  writeMap(AUTO_WORK_MEMORY_STORAGE_KEY, map);
}

export function clearWorkAutoMemory(workId: string): void {
  const map = readMap<WorkAutoMemory>(AUTO_WORK_MEMORY_STORAGE_KEY);
  delete map[workId];
  writeMap(AUTO_WORK_MEMORY_STORAGE_KEY, map);
}

/* =========================================================================
 * 4. 요약 처리 포인터 관리 (트래커)
 * ========================================================================= */
export function getMemoryTracker(chatId: string): MemoryTracker {
  return (
    readMap<MemoryTracker>(MEMORY_TRACKER_STORAGE_KEY)[chatId] ?? {
      lastSummarizedMessageId: null,
      summarizedCount: 0,
      lastRunTimestamp: 0,
    }
  );
}

export function updateMemoryTracker(chatId: string, lastMessageId: string, processedCount: number): void {
  const map = readMap<MemoryTracker>(MEMORY_TRACKER_STORAGE_KEY);
  const prev = map[chatId] ?? { lastSummarizedMessageId: null, summarizedCount: 0, lastRunTimestamp: 0 };
  map[chatId] = {
    lastSummarizedMessageId: lastMessageId,
    summarizedCount: prev.summarizedCount + processedCount,
    lastRunTimestamp: Date.now(),
  };
  writeMap(MEMORY_TRACKER_STORAGE_KEY, map);
}

export function resetMemoryTracker(chatId: string): void {
  const map = readMap<MemoryTracker>(MEMORY_TRACKER_STORAGE_KEY);
  delete map[chatId];
  writeMap(MEMORY_TRACKER_STORAGE_KEY, map);
}

/* =========================================================================
 * 5. 대화 스트릭 (기존 기능 100% 보존)
 * ========================================================================= */
export function getConversationStreak(workId: string): ConversationStreak {
  return readMap<ConversationStreak>(STREAK_STORAGE_KEY)[workId] ?? { days: 0, lastDate: "" };
}

export function recordConversationDay(workId: string, date = new Date()): ConversationStreak {
  const today = todayKey(date);
  const streaks = readMap<ConversationStreak>(STREAK_STORAGE_KEY);
  const previous = streaks[workId];
  const days =
    previous?.lastDate === today
      ? Math.max(1, previous.days)
      : previous?.lastDate && dayDistance(previous.lastDate, today) === 1
        ? previous.days + 1
        : 1;
  const current = { days, lastDate: today };
  streaks[workId] = current;
  writeMap(STREAK_STORAGE_KEY, streaks);
  return current;
}
