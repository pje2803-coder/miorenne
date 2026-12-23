import { describe, expect, it } from "vitest";
import { selectHistoryForPrompt } from "@/lib/openrouter";
import type { ChatMessage } from "@/lib/store";

describe("selectHistoryForPrompt sliding window", () => {
  function makeMessages(count: number): ChatMessage[] {
    return Array.from({ length: count }, (_, i) => ({
      id: `m-${i}`,
      role: i === 0 ? "assistant" : i % 2 === 1 ? "user" : "assistant",
      content: `메시지 ${i}의 내용입니다.`,
      createdAt: 1000 + i,
    }));
  }

  it("returns all messages when within turn limits", () => {
    const list = makeMessages(6);
    const selected = selectHistoryForPrompt(list, { maxRecentTurns: 10 });
    expect(selected).toHaveLength(6);
    expect(selected[0]?.id).toBe("m-0");
    expect(selected[5]?.id).toBe("m-5");
  });

  it("keeps opening assistant message and takes recent N turns when long", () => {
    const list = makeMessages(30);
    const selected = selectHistoryForPrompt(list, { maxRecentTurns: 6 });

    // opening (m-0) + recent 6 (m-24 ~ m-29) => 총 7개
    expect(selected[0]?.id).toBe("m-0");
    expect(selected[selected.length - 1]?.id).toBe("m-29");
    expect(selected).toHaveLength(7);
  });

  it("respects maxCharacters constraint while keeping recent messages", () => {
    const list: ChatMessage[] = [
      { id: "m-0", role: "assistant", content: "안녕하세요.", createdAt: 1 },
      { id: "m-1", role: "user", content: "A".repeat(500), createdAt: 2 },
      { id: "m-2", role: "assistant", content: "B".repeat(500), createdAt: 3 },
      { id: "m-3", role: "user", content: "C".repeat(500), createdAt: 4 },
      { id: "m-4", role: "assistant", content: "D".repeat(500), createdAt: 5 },
      { id: "m-5", role: "user", content: "최신 질문", createdAt: 6 },
    ];

    const selected = selectHistoryForPrompt(list, { maxCharacters: 1100 });
    expect(selected[0]?.id).toBe("m-0");
    expect(selected[selected.length - 1]?.id).toBe("m-5");
  });
});
