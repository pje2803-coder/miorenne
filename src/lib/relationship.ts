/**
 * 호감도 & 관계 레벨 시스템
 *
 * - affection (0~100): 내부 수치. 사용자에게 직접 노출하지 않는다.
 * - relationshipLevel (1~6): 사용자에게 보이는 관계 단계.
 *
 * 중요: 호감도 임계값 도달만으로 레벨이 오르지 않는다.
 * 대화 맥락(AI 판단)이 함께 갖춰져야 `tryAdvanceLevel`이 1단계씩 올린다.
 * 레벨 6(연인)은 사귀기 버튼 명시 확인 후에만 전환된다.
 */

export type RelationshipSpeed = "slow" | "normal" | "fast";

export const RELATIONSHIP_LEVELS: Record<number, string> = {
  1: "낯선 사이",
  2: "안면이 있는 사이",
  3: "친근한 사이",
  4: "특별한 사이",
  5: "서로에게 마음이 가는 사이",
  6: "연인",
};

/** 관계 레벨 1~5로 올라가기 위한 최소 호감도 (속도별) */
const THRESHOLDS: Record<RelationshipSpeed, number[]> = {
  //         lv1->2  lv2->3  lv3->4  lv4->5  lv4->6(연인은 별도)
  slow:   [0,  25,     45,     65,     85,     100],
  normal: [0,  15,     30,     50,     70,     100],
  fast:   [0,   8,     18,     32,     50,     100],
};

/** 현재 affection 과 speed 로 "자동 허용 최대 레벨"을 계산한다. (연인=6은 반환 안 함) */
export function maxAutoLevel(affection: number, speed: RelationshipSpeed): number {
  const thr = THRESHOLDS[speed];
  let level = 1;
  for (let i = 1; i <= 4; i++) {
    if (affection >= (thr[i] ?? 100)) level = i + 1;
  }
  return level; // 최대 5
}

/**
 * 대화 한 턴 뒤 호감도 조정.
 * - delta: AI 응답 태그에서 추출한 값 or 기본 +1
 * - 범위 0~100 클램프
 */
export function clampAffection(current: number, delta: number): number {
  return Math.min(100, Math.max(0, (current ?? 0) + delta));
}

/**
 * 레벨 1~5 범위에서 조건이 맞으면 한 단계 올린다.
 * - 현재 레벨 < maxAutoLevel 이고 대화 맥락 조건(aiAllows)이 true일 때만.
 * - 레벨 6(연인) 전환은 여기서 하지 않는다 — 사귀기 버튼 별도 처리.
 */
export function tryAdvanceLevel(
  currentLevel: number,
  affection: number,
  speed: RelationshipSpeed,
  aiAllows: boolean,
): number {
  if (currentLevel >= 5) return currentLevel;
  const max = maxAutoLevel(affection, speed);
  if (aiAllows && currentLevel < max) return currentLevel + 1;
  return currentLevel;
}

/** AI 응답 텍스트에서 호감도 힌트 태그를 파싱한다. */
export function parseAffectionDelta(text: string): number {
  // 예: [affection:+5] 또는 [affection:-3]
  const m = text.match(/\[affection:([+-]?\d+)\]/i);
  if (m) return Number(m[1]);
  return 1; // 기본 +1
}

/** AI 응답에 관계 진전 허용 힌트가 있는지 확인한다. */
export function parseRelationshipAdvance(text: string): boolean {
  // AI가 [relationship:advance] 를 출력하면 레벨 상승 허용
  return /\[relationship:advance\]/i.test(text);
}
