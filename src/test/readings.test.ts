import { beforeEach, describe, expect, it } from "vitest";
import {
  analyzeRomanceTaste,
  clearPastLifeResult,
  loadDailyTarot,
  loadPastLifeResult,
  recommendWorks,
  saveDailyTarot,
  savePastLifeResult,
  type RomanceArchetype,
} from "@/lib/readings";
import type { Work } from "@/lib/store";

const work = (id: string, patch: Partial<Work> = {}): Work => ({
  id,
  title: id,
  characterName: "인연",
  avatar: "preset:default",
  tagline: "오래된 인연",
  greeting: "어서 오세요.",
  publicInfo: "",
  systemPrompt: "",
  createdByMe: false,
  createdAt: 1,
  ...patch,
});

describe("romance readings", () => {
  beforeEach(() => localStorage.clear());

  it("analyzes four answers and resolves ties consistently", () => {
    expect(analyzeRomanceTaste(["devotion", "devotion", "reunion", "devotion"])).toBe("devotion");
    expect(analyzeRomanceTaste(["rivals", "reunion", "temptation", "devotion"])).toBe("reunion");
  });

  it("ranks characters with matching themes before recent fallbacks", () => {
    const matched = work("matched", { tags: ["금지된 유혹"] });
    const fallback = work("fallback", { createdAt: 100 });
    expect(recommendWorks([fallback, matched], "temptation").map(({ id }) => id)).toEqual(["matched"]);
    expect(recommendWorks([fallback], "reunion").map(({ id }) => id)).toEqual(["fallback"]);
  });

  it("persists and clears the completed past-life reading", () => {
    const result = { archetype: "rivals" as RomanceArchetype, answers: ["rivals"], completedAt: 42 };
    savePastLifeResult(result);
    expect(loadPastLifeResult()).toEqual(result);
    clearPastLifeResult();
    expect(loadPastLifeResult()).toBeNull();
  });

  it("allows one tarot card per local date and ignores older dates", () => {
    expect(saveDailyTarot(1, "2026-11-15")).toEqual({ date: "2026-11-15", cardIndex: 1 });
    expect(loadDailyTarot("2026-11-15")).toEqual({ date: "2026-11-15", cardIndex: 1 });
    expect(saveDailyTarot(2, "2026-11-15")).toEqual({ date: "2026-11-15", cardIndex: 1 });
    expect(loadDailyTarot("2026-11-16")).toBeNull();
    expect(saveDailyTarot(3, "2026-11-15")).toBeNull();
  });
});
