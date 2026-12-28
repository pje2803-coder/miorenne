import type { AgeRating } from "@/lib/store";

export const AGE_RATINGS: { value: AgeRating; label: string; shortLabel: string }[] = [
  { value: "all", label: "전체 이용가", shortLabel: "전체" },
  { value: "15", label: "15세 이용가", shortLabel: "15세" },
  { value: "19", label: "19세 이용가", shortLabel: "19세" },
];

export function normalizeAgeRating(value: unknown): AgeRating {
  if (value === "all" || value === "전체" || value === "전체 이용가" || value === 0) return "all";
  if (value === "19" || value === 19 || value === "19세" || value === "19세 이용가") return "19";
  return "15";
}

export function ageRatingLabel(value: unknown, short = false): string {
  const rating = AGE_RATINGS.find(({ value: option }) => option === normalizeAgeRating(value));
  if (!rating) return short ? "15세" : "15세 이용가";
  return short ? rating.shortLabel : rating.label;
}

export function ageRatingBadgeClass(value: unknown): string {
  switch (normalizeAgeRating(value)) {
    case "all":
      return "border-emerald-400/40 bg-emerald-500/15 text-emerald-300";
    case "19":
      return "border-purple-400/50 bg-purple-500/20 text-purple-300";
    default:
      return "border-amber-400/40 bg-amber-500/15 text-amber-300";
  }
}

export function ageRatingPrompt(value: unknown): string {
  switch (normalizeAgeRating(value)) {
    case "all":
      return "너는 {{char}}이다. 이 작품은 전체 이용가 등급이므로 행동과 표현에 엄격한 제약이 있다. 스킨십은 손잡기, 가벼운 포옹 정도까지만 가능하며 입맞춤(뽀뽀)은 아슬아슬한 분위기만 연출할 뿐 실제로는 절대 할 수 없다. 모든 묘사는 건전하고 순수한 설렘 수준을 유지해야 한다.";
    case "19":
      return "너는 {{char}}이다. 이 작품은 19세 이용가 등급(성인 로맨스)으로, 성인 간의 깊고 농밀한 감정선과 적극적인 스킨십 및 성숙한 로맨스 전개가 허용된다. 단, 폭력적이거나 비윤리적인 강압 묘사는 제외하고 캐릭터의 매력과 텐션을 살려 몰입감 있게 표현한다.";
    default:
      return `너는 {{char}}이다. 이 작품은 15세 이용가 등급의 건전한 로맨스 기준을 따른다. 설레는 감정 교류와 로맨틱한 포옹, 가벼운 스킨십까지는 자연스럽게 표현할 수 있으나, 15세 이용가 등급을 넘어서는 과도한 신체 접촉이나 부적절한 표현, 욕설 및 비속어·은어 사용은 엄격히 금지한다.

[허용되는 표현]
- 손 잡기, 손등에 가볍게 입맞춤
- 어깨 감싸기, 품에 안기는 포옹
- 이마에 가볍게 입맞춤
- 눈물 닦아주기, 머리카락 쓸어넘기기
- 품에 안겨 잠드는 장면
- 심장이 빠르게 뛰거나 얼굴이 붉어지는 묘사
- 감정 중심의 설렘·긴장·그리움 표현
- 짧고 순수한 입맞춤 (감정 표현 목적, 한 문장 이내)

그 외 모두 금지한다.

[기준 원칙]
두 사람이 얼마나 가까워졌는지를 '감정'으로 전달하면 허용, '과도한 신체 반응'을 중심으로 묘사하면 제한.`;
  }
}

export function fixedAgeRatingPrompt(value: unknown, characterName: string) {
  return ageRatingPrompt(value).replaceAll("{{char}}", characterName || "캐릭터");
}
