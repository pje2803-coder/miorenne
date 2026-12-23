import { beforeEach, describe, expect, it } from "vitest";
import {
  getUnsummarizedMessages,
  parseExtractionResponse,
} from "@/lib/memory-extractor";
import { updateMemoryTracker } from "@/lib/character-memory";
import type { ChatMessage } from "@/lib/store";

beforeEach(() => localStorage.clear());

describe("memory extractor logic", () => {
  it("parses valid JSON and markdown wrapped JSON responses", () => {
    const rawJson = JSON.stringify({
      characterMemory: {
        relationshipStatus: "연인",
        newPromises: ["카페 가기"],
      },
    });

    const parsed1 = parseExtractionResponse(rawJson);
    expect(parsed1?.characterMemory?.relationshipStatus).toBe("연인");
    expect(parsed1?.characterMemory?.newPromises).toContain("카페 가기");

    const markdownJson = `\`\`\`json\n${rawJson}\n\`\`\``;
    const parsed2 = parseExtractionResponse(markdownJson);
    expect(parsed2?.characterMemory?.relationshipStatus).toBe("연인");
  });

  it("extracts unsummarized messages incrementally based on tracker", () => {
    const messages: ChatMessage[] = [
      { id: "m-1", role: "assistant", content: "안녕", createdAt: 1 },
      { id: "m-2", role: "user", content: "반가워", createdAt: 2 },
      { id: "m-3", role: "assistant", content: "오늘 어때?", createdAt: 3 },
      { id: "m-4", role: "user", content: "좋아", createdAt: 4 },
      { id: "m-5", role: "assistant", content: "다행이야", createdAt: 5 },
    ];

    // 최초: 5개 모두 대상
    const first = getUnsummarizedMessages("chat-test", messages);
    expect(first.unsummarized).toHaveLength(5);
    expect(first.lastId).toBe("m-5");

    // m-3까지 요약 완료 처리
    updateMemoryTracker("chat-test", "m-3", 3);

    // 이후: m-4, m-5 두 개만 대상
    const second = getUnsummarizedMessages("chat-test", messages);
    expect(second.unsummarized).toHaveLength(2);
    expect(second.unsummarized[0]?.id).toBe("m-4");
    expect(second.unsummarized[1]?.id).toBe("m-5");
    expect(second.lastId).toBe("m-5");
  });
});
