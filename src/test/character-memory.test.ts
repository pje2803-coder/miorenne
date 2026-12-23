import { beforeEach, describe, expect, it } from "vitest";
import {
  clearCharacterAutoMemory,
  clearWorkAutoMemory,
  getCharacterAutoMemory,
  getCharacterMemory,
  getCharacterMemoryKey,
  getConversationStreak,
  getMemoryTracker,
  getWorkAutoMemory,
  recordConversationDay,
  saveCharacterAutoMemory,
  saveCharacterMemory,
  saveWorkAutoMemory,
  updateMemoryTracker,
} from "@/lib/character-memory";

beforeEach(() => localStorage.clear());

describe("character memory and conversation streak", () => {
  it("stores one memory per work for manual memory", () => {
    saveCharacterMemory("work-a", "첫 기념일은 5월 1일");
    saveCharacterMemory("work-b", "오래된 친구 관계");
    expect(getCharacterMemory("work-a")).toBe("첫 기념일은 5월 1일");
    expect(getCharacterMemory("work-b")).toBe("오래된 친구 관계");
  });

  it("starts at one, increments on consecutive dates and resets after a gap", () => {
    expect(recordConversationDay("work-a", new Date(2026, 10, 14)).days).toBe(1);
    expect(recordConversationDay("work-a", new Date(2026, 10, 14)).days).toBe(1);
    expect(recordConversationDay("work-a", new Date(2026, 10, 15)).days).toBe(2);
    expect(recordConversationDay("work-a", new Date(2026, 10, 17)).days).toBe(1);
    expect(getConversationStreak("work-a").lastDate).toBe("2026-11-17");
  });

  it("stores and separates character-specific auto memory", () => {
    saveCharacterAutoMemory("work-1", "서린", {
      workId: "work-1",
      characterName: "서린",
      relationshipStatus: "비밀을 나눈 친구",
      promises: ["비 오는 날 카페에서 만나기"],
      keyEvents: ["서재에서 첫 대화"],
      userPreferences: ["바닐라 라떼 선호"],
      lastUpdated: Date.now(),
    });

    saveCharacterAutoMemory("work-1", "이준", {
      workId: "work-1",
      characterName: "이준",
      relationshipStatus: "어색한 직장 상사",
      promises: ["내일 보고서 제출"],
      keyEvents: ["회의실에서 만남"],
      userPreferences: [],
      lastUpdated: Date.now(),
    });

    const seorin = getCharacterAutoMemory("work-1", "서린");
    const ijun = getCharacterAutoMemory("work-1", "이준");

    expect(seorin?.relationshipStatus).toBe("비밀을 나눈 친구");
    expect(seorin?.promises).toContain("비 오는 날 카페에서 만나기");
    expect(ijun?.relationshipStatus).toBe("어색한 직장 상사");
    expect(ijun?.promises).toContain("내일 보고서 제출");

    clearCharacterAutoMemory("work-1", "서린");
    expect(getCharacterAutoMemory("work-1", "서린")).toBeNull();
    expect(getCharacterAutoMemory("work-1", "이준")).not.toBeNull();
  });

  it("stores work-common auto memory independently", () => {
    saveWorkAutoMemory("work-1", {
      workId: "work-1",
      sharedEvents: ["가문의 축제가 열림", "도서관에 화재가 발생함"],
      worldState: "가문 간의 긴장이 고조된 상태",
      lastUpdated: Date.now(),
    });

    const workMem = getWorkAutoMemory("work-1");
    expect(workMem?.sharedEvents).toHaveLength(2);
    expect(workMem?.worldState).toBe("가문 간의 긴장이 고조된 상태");

    clearWorkAutoMemory("work-1");
    expect(getWorkAutoMemory("work-1")).toBeNull();
  });

  it("tracks memory summarization progress without losing pointer", () => {
    expect(getMemoryTracker("chat-1").lastSummarizedMessageId).toBeNull();
    updateMemoryTracker("chat-1", "msg-10", 10);

    const tracker = getMemoryTracker("chat-1");
    expect(tracker.lastSummarizedMessageId).toBe("msg-10");
    expect(tracker.summarizedCount).toBe(10);
  });
});
