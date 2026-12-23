import { describe, expect, it } from "vitest";
import { buildSystemPrompt } from "@/lib/openrouter";
import type { Work } from "@/lib/store";

function sampleWork(): Work {
  return {
    id: "work-test",
    title: "달빛의 약속",
    characterName: "도윤",
    avatar: "preset:test",
    tagline: "달빛 아래의 약속",
    greeting: "어서 와요.",
    systemPrompt: "차분하고 다정한 인물이다.",
    createdByMe: false,
    createdAt: 1,
  };
}

describe("buildSystemPrompt persona instructions", () => {
  it("includes the selected protagonist persona in the system prompt", () => {
    const prompt = buildSystemPrompt(sampleWork(), {
      name: "윤서린",
      appearance: "짙은 갈색 머리와 고요한 눈빛",
      personality: "오래된 서점을 운영하며 도윤과 소꿉친구였다.",
    });

    expect(prompt).toContain("윤서린");
    expect(prompt).toContain("짙은 갈색 머리와 고요한 눈빛");
    expect(prompt).toContain("오래된 서점을 운영하며 도윤과 소꿉친구였다.");
    expect(prompt).toContain("사용자의 행동, 대사, 생각을 대신 서술하지 않는다");
  });

  it("does not invent a user name when no persona is selected", () => {
    const prompt = buildSystemPrompt(sampleWork());
    expect(prompt).toContain("별도 페르소나가 선택되지 않았다");
    expect(prompt).toContain("사용자의 이름이나 배경을 임의로 단정하지 말고");
  });

  it("includes optional side characters and replaces user tokens", () => {
    const prompt = buildSystemPrompt(
      { ...sampleWork(), sideCharacters: "민재 — {{user}}의 오랜 친구이며 장난스럽다." },
      { name: "윤서린", appearance: "", personality: "" },
    );
    expect(prompt).toContain("[주변 인물 / 서브 캐릭터]");
    expect(prompt).toContain("민재 — 윤서린의 오랜 친구이며 장난스럽다.");
  });

  it("locks creator-defined plot by default and includes approved plot notes", () => {
    const prompt = buildSystemPrompt({ ...sampleWork(), plotNotes: "두 사람은 오래전 약속을 했다." });
    expect(prompt).toContain("[플롯 고정 — 반드시 준수]");
    expect(prompt).toContain("두 사람은 오래전 약속을 했다.");
    expect(prompt).toContain("[설정 수정 제안: 변경할 구체적인 설정 내용]");
    expect(buildSystemPrompt({ ...sampleWork(), plotLocked: false })).not.toContain("[플롯 고정 — 반드시 준수]");
  });

  it("puts the fixed rating rule first and includes episode and memory context", () => {
    const work = {
      ...sampleWork(),
      characterName: "도윤",
      ageRating: "15" as const,
      episodeBody: "두 사람은 겨울 축제에서 다시 만난다.",
    };
    const prompt = buildSystemPrompt(work, null, "오늘은 두 사람이 처음 만난 지 100일이다.");
    expect(prompt.startsWith("너는 도윤이다. 이 작품은 15세 이용가 등급이므로 적정 수위를 지켜야 한다." )).toBe(true);
    expect(prompt).toContain("[기억보관소");
    expect(prompt).toContain("오늘은 두 사람이 처음 만난 지 100일이다.");
    expect(prompt).toContain("[본문 / 에피소드");
    expect(prompt).toContain("두 사람은 겨울 축제에서 다시 만난다.");
  });

  it("uses rating-aware romantic guidance without permitting graphic sexual content", () => {
    expect(buildSystemPrompt({ ...sampleWork(), ageRating: "all" })).toContain("전체 이용가");
    expect(buildSystemPrompt({ ...sampleWork(), ageRating: "15" })).toContain("15세 이용가");
    const adultPrompt = buildSystemPrompt({ ...sampleWork(), ageRating: "19" });
    expect(adultPrompt).toContain("19세 이용가");
    expect(adultPrompt).toContain("너는 도윤이다. 이 작품은 19세 이용가 등급(성인 로맨스)");
    expect(adultPrompt).toContain("폭력적이거나 비윤리적인 강압 묘사는 제외");
  });
});
