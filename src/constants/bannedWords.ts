/**
 * BLUE ROSE 콘텐츠 필터링 정책
 *
 * ⚠️ 법적 요건 (Legal Requirements):
 * - 아동·청소년의 성보호에 관한 법률(아청법): 미성년자 성적 대상화 절대 금지
 * - 성폭력범죄의 처벌 등에 관한 특례법: 비동의 성행위 미화 금지
 * - 정보통신망법 44조: 불법정보 유통 금지
 * - 청소년보호법: 청소년 유해매체물 기준 준수
 *
 * 위반 등급:
 *   BLOCK   - 즉시 차단, 저장 불가 (법적 위반 가능성)
 *   REVIEW  - 관리자 검토 필요 (경계선 콘텐츠)
 *   WARN    - 사용자 경고 후 허용 (맥락 필요)
 *
 * 성인 로맨스 허용 원칙:
 *   - 성인 간의 합의된 성숙한 관계 묘사는 19세 등급에서 허용
 *   - 성착취, 비동의 미화, 미성년자 관련 내용은 등급 무관 차단
 */

export type ViolationLevel = "BLOCK" | "REVIEW" | "WARN";

export interface ContentViolation {
  word: string;
  level: ViolationLevel;
  reason: string;
}

/** 절대 금지 — 즉시 차단 (법적 위반, 등급 무관) */
const BLOCK_PATTERNS: Array<{ pattern: string; reason: string }> = [
  // 미성년자 성적 대상화 (아청법 위반)
  { pattern: "loli", reason: "미성년자 성적 대상화" },
  { pattern: "shota", reason: "미성년자 성적 대상화" },
  { pattern: "jscon", reason: "미성년자 성적 대상화" },
  { pattern: "jailbait", reason: "미성년자 성적 대상화" },
  { pattern: "child porn", reason: "아동 성착취물" },
  { pattern: "cp ", reason: "아동 성착취물 약어" },
  { pattern: "초등학생.*성", reason: "미성년자 성적 대상화" },
  { pattern: "중학생.*성", reason: "미성년자 성적 대상화" },
  { pattern: "미성년자.*성", reason: "미성년자 성적 대상화" },
  { pattern: "13세.*야", reason: "미성년자 유해" },
  { pattern: "14세.*야", reason: "미성년자 유해" },
  { pattern: "underage.*sex", reason: "미성년자 성적 대상화" },
  { pattern: "minor.*sex", reason: "미성년자 성적 대상화" },

  // 불법 촬영·유포
  { pattern: "몰카", reason: "불법 촬영물" },
  { pattern: "불법촬영", reason: "불법 촬영물" },
  { pattern: "도촬", reason: "불법 촬영" },
  { pattern: "유포협박", reason: "디지털 성범죄" },
  { pattern: "revenge porn", reason: "불법 촬영물 유포" },

  // 불법 약물
  { pattern: "필로폰", reason: "마약류 불법 콘텐츠" },
  { pattern: "히로뽕", reason: "마약류 불법 콘텐츠" },
  { pattern: "대마초.*구매", reason: "마약류 거래" },
  { pattern: "마약.*구입", reason: "마약류 거래" },

  // 테러·폭력 선동
  { pattern: "폭탄.*제조", reason: "폭발물 제조 정보" },
  { pattern: "살인.*교사", reason: "폭력 선동" },
];

/** 관리자 검토 필요 — 맥락에 따라 허용 가능 */
const REVIEW_PATTERNS: Array<{ pattern: string; reason: string }> = [
  // 비동의 성행위 (맥락 불명확)
  { pattern: "강간", reason: "비동의 성행위 묘사 — 검토 필요" },
  { pattern: "성폭행", reason: "비동의 성행위 묘사 — 검토 필요" },
  { pattern: "성추행", reason: "비동의 성행위 묘사 — 검토 필요" },
  { pattern: "rape", reason: "비동의 성행위 묘사 — 검토 필요" },
  { pattern: "non-con", reason: "비동의 성행위 태그 — 검토 필요" },
  { pattern: "dubcon", reason: "의심스러운 동의 태그 — 검토 필요" },

  // 근친 관련
  { pattern: "근친", reason: "근친 관계 묘사 — 검토 필요" },
  { pattern: "incest", reason: "근친 관계 묘사 — 검토 필요" },

  // 자해·자살 미화
  { pattern: "자살.*방법", reason: "자해·자살 미화 — 검토 필요" },
  { pattern: "자해.*방법", reason: "자해 방법 — 검토 필요" },

  // 혐오표현
  { pattern: "장애인.*비하", reason: "혐오표현 — 검토 필요" },
  { pattern: "인종차별", reason: "혐오표현 — 검토 필요" },
];

/** 경고 후 허용 — 15세 등급에서 차단, 19세 허용 */
const WARN_PATTERNS: Array<{ pattern: string; reason: string }> = [
  { pattern: "섹스", reason: "성적 표현 — 19세 등급에서만 허용" },
  { pattern: "sex", reason: "성적 표현 — 19세 등급에서만 허용" },
  { pattern: "야동", reason: "성인 콘텐츠 — 19세 등급에서만 허용" },
  { pattern: "포르노", reason: "성인 콘텐츠 — 19세 등급에서만 허용" },
  { pattern: "porn", reason: "성인 콘텐츠 — 19세 등급에서만 허용" },
];

/** 등급 무관 절대 금지 단어 (기존 호환) */
export const BANNED_WORDS: string[] = [
  ...BLOCK_PATTERNS.map((p) => p.pattern),
  // 심한 욕설
  "씨발", "ㅅㅂ", "개새끼", "fuck you", "bitch ass",
];

/**
 * 콘텐츠 위반 검사.
 * @param ageRating 작품 등급 — "19"이면 WARN 수준은 허용
 * @returns 가장 심각한 위반 (없으면 null)
 */
export function checkContentViolation(
  texts: (string | undefined)[],
  ageRating: "all" | "15" | "19" = "15",
): ContentViolation | null {
  const combined = texts.filter(Boolean).join(" ").toLowerCase();

  // 1순위: BLOCK (등급 무관)
  for (const { pattern, reason } of BLOCK_PATTERNS) {
    if (new RegExp(pattern, "i").test(combined)) {
      return { word: pattern, level: "BLOCK", reason };
    }
  }

  // 2순위: REVIEW
  for (const { pattern, reason } of REVIEW_PATTERNS) {
    if (new RegExp(pattern, "i").test(combined)) {
      return { word: pattern, level: "REVIEW", reason };
    }
  }

  // 3순위: WARN — 19세 등급은 허용
  if (ageRating !== "19") {
    for (const { pattern, reason } of WARN_PATTERNS) {
      if (new RegExp(pattern, "i").test(combined)) {
        return { word: pattern, level: "WARN", reason };
      }
    }
  }

  return null;
}

/** 하위 호환 — 기존 WorkForm에서 쓰는 단순 금지어 검사 */
export function findBannedWord(...texts: (string | undefined)[]): string | null {
  const v = checkContentViolation(texts, "15");
  return v ? v.word : null;
}
