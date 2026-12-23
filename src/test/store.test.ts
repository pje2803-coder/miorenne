import { beforeEach, describe, expect, it } from "vitest";
import {
  actions,
  chatsForWork,
  DEFAULT_MODEL,
  loadState,
  resetStoreForTests,
  RECOMMENDED_MODELS,
  STORAGE_KEYS,
  startingMessages,
} from "@/lib/store";
import { OFFICIAL_WORKS } from "@/lib/official";
import { draftKey, readDraft, writeDraft, EMPTY_DRAFT } from "@/lib/draft";

beforeEach(() => {
  localStorage.clear();
  resetStoreForTests();
});

const msg = (content: string) => ({ id: content, role: "user" as const, content, createdAt: 1 });

describe("store", () => {
  it("uses the Nemotron Ultra free model by default", () => {
    expect(DEFAULT_MODEL).toBe("nvidia/nemotron-3-ultra-550b-a55b:free");
    expect(loadState().settings.model).toBe(DEFAULT_MODEL);
  });

  it("keeps the two sample works on first visit", () => {
    const samples = loadState().works.filter((w) => w.isSample);
    expect(samples).toHaveLength(2);
    expect(samples.every((work) => work.ageRating === "15")).toBe(true);
  });

  it("normalizes missing and supported age ratings when loading works", () => {
    localStorage.setItem(STORAGE_KEYS.works, JSON.stringify([
      { id: "legacy-rating", title: "기존 작품", characterName: "인물", ageRating: undefined },
      { id: "all-rating", title: "전체 작품", characterName: "인물", ageRating: "all" },
      { id: "adult-rating", title: "성인 작품", characterName: "인물", ageRating: "19" },
    ]));
    const works = loadState().works;
    expect(works.find(({ id }) => id === "legacy-rating")?.ageRating).toBe("15");
    expect(works.find(({ id }) => id === "all-rating")?.ageRating).toBe("all");
    expect(works.find(({ id }) => id === "adult-rating")?.ageRating).toBe("19");
  });

  it("keeps episode body optional for old works and persists it for new works", () => {
    localStorage.setItem(STORAGE_KEYS.works, JSON.stringify([
      { id: "old-episode-work", title: "기존 작품", characterName: "인물", greeting: "시작", systemPrompt: "설정" },
      { id: "episode-work", title: "에피소드 작품", characterName: "인물", episodeBody: "겨울 축제에서 재회한다." },
    ]));
    const works = loadState().works;
    expect(works.find(({ id }) => id === "old-episode-work")?.episodeBody).toBe("");
    expect(works.find(({ id }) => id === "episode-work")?.episodeBody).toBe("겨울 축제에서 재회한다.");
    actions.saveWork({ ...works.find(({ id }) => id === "old-episode-work")!, episodeBody: "다음 날 다시 만난다." });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.works)!)).toContainEqual(
      expect.objectContaining({ id: "old-episode-work", episodeBody: "다음 날 다시 만난다." }),
    );
  });

  it("defaults missing side-character data on old works and persists new content", () => {
    localStorage.setItem(STORAGE_KEYS.works, JSON.stringify([
      { id: "old-work", title: "기존 작품", characterName: "인물", systemPrompt: "세계관" },
      { id: "new-work", title: "새 작품", characterName: "인물", sideCharacters: "친구 — 다정함" },
    ]));
    const works = loadState().works;
    expect(works.find(({ id }) => id === "old-work")?.sideCharacters).toBe("");
    expect(works.find(({ id }) => id === "old-work")?.plotLocked).toBe(true);
    expect(works.find(({ id }) => id === "old-work")?.plotNotes).toBe("");
    expect(works.find(({ id }) => id === "new-work")?.sideCharacters).toBe("친구 — 다정함");
    actions.saveWork({ ...works.find(({ id }) => id === "old-work")!, sideCharacters: "라이벌 — 승부욕이 강함", plotNotes: "오래된 약속" });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.works)!)).toContainEqual(
      expect.objectContaining({ id: "old-work", sideCharacters: "라이벌 — 승부욕이 강함", plotLocked: true, plotNotes: "오래된 약속" }),
    );
  });

  it("always shows the five official works, even on a brand-new device", () => {
    const names = loadState()
      .works.filter((w) => w.isOfficial)
      .map((w) => w.characterName);
    expect(names).toEqual(["서이준", "강도윤", "한태오", "백시우", "유하진"]);
  });

  it("persists edits and deletions for official works", () => {
    const official = loadState().works.find((w) => w.id === OFFICIAL_WORKS[0]!.id)!;
    actions.saveWork({ ...official, title: "수정된 공식 작품" });
    resetStoreForTests();
    expect(loadState().works.find((w) => w.id === official.id)?.title).toBe("수정된 공식 작품");

    actions.deleteWork(official.id);
    const deletedIds = JSON.parse(localStorage.getItem(STORAGE_KEYS.deletedIds)!) as string[];
    expect(deletedIds).toContain(official.id);
    resetStoreForTests();
    expect(loadState().works.some((w) => w.id === official.id)).toBe(false);
  });

  it("does not re-add deleted samples on the next visit", () => {
    const sample = loadState().works.find((w) => w.isSample)!;
    actions.deleteWork(sample.id);
    resetStoreForTests();
    expect(loadState().works.filter((w) => w.isSample)).toHaveLength(1);
  });

  it("a new chat keeps the old one with the same character", () => {
    const work = loadState().works[0]!;
    actions.setMessages("c1", work.id, [msg("첫 대화")]);
    const id = actions.newChat(work);
    const list = chatsForWork(actions.getState().chats, work.id);
    expect(list.map((c) => c.id).sort()).toEqual(["c1", id].sort());
    expect(actions.getState().chats["c1"]!.messages[0]!.content).toBe("첫 대화");
  });

  it("persists user personas and chat persona selection across message updates and reloads", () => {
    const work = loadState().works[0]!;
    const persona = {
      id: "persona-test",
      name: "서린",
      appearance: "검은 머리",
      personality: "다정한 서점 주인",
      createdAt: 123,
    };
    actions.saveUserPersona(persona);
    actions.setChatPersona("persona-chat", work.id, `user:${persona.id}`);
    actions.setMessages("persona-chat", work.id, [msg("안녕")]);

    resetStoreForTests();
    const restored = loadState();
    expect(restored.userPersonas).toEqual([persona]);
    expect(restored.chats["persona-chat"]?.personaId).toBe(`user:${persona.id}`);

    actions.deleteUserPersona(persona.id);
    expect(actions.getState().userPersonas).toEqual([]);
    expect(actions.getState().chats["persona-chat"]?.personaId).toBeNull();
  });

  it("saves optional creator personas on works and carries a chosen persona to a new chat", () => {
    const work = loadState().works[0]!;
    const withPersona = {
      ...work,
      creatorPersonas: [
        { name: "서린", image: "data:image/jpeg;base64,abc", appearance: "은빛 머리", personality: "고요한 성격" },
        null,
      ] as const,
    };
    actions.saveWork(withPersona);
    const chatId = actions.newChat(withPersona, "creator:1");

    resetStoreForTests();
    const restored = loadState();
    expect(restored.works.find(({ id }) => id === work.id)?.creatorPersonas).toEqual(withPersona.creatorPersonas);
    expect(restored.chats[chatId]?.personaId).toBe("creator:1");
  });

  it("keeps sample edits and deletions across reloads without reseeding deleted samples", () => {
    const sample = loadState().works.find((w) => w.isSample)!;
    actions.saveWork({ ...sample, title: "수정된 샘플" });
    resetStoreForTests();
    expect(loadState().works.find((w) => w.id === sample.id)?.title).toBe("수정된 샘플");

    actions.deleteWork(sample.id);
    resetStoreForTests();
    expect(loadState().works.some((w) => w.id === sample.id)).toBe(false);
  });

  it("recovers legacy character arrays from other localStorage keys", () => {
    localStorage.setItem(
      "rosebound_customCharacters",
      JSON.stringify([
        {
          id: "legacy-character-1",
          name: "복구된 인물",
          imageUrl: "https://example.test/avatar.jpg",
          firstMessage: "첫 인사 원문",
          personality: "차분한 성격",
          extraSetting: "추가 설정",
        },
      ]),
    );

    const restored = loadState().works.find((work) => work.id === "legacy-character-1");
    expect(restored).toMatchObject({
      characterName: "복구된 인물",
      avatar: "https://example.test/avatar.jpg",
      greeting: "첫 인사 원문",
      systemPrompt: "차분한 성격",
      extraSetting: "추가 설정",
    });
  });

  it("prefers the latest updated legacy record for a duplicate ID", () => {
    localStorage.setItem(
      STORAGE_KEYS.works,
      JSON.stringify([
        {
          id: "duplicate-work",
          title: "오래된 제목",
          characterName: "인물",
          avatar: "preset:one",
          greeting: "인사",
          updatedAt: 10,
        },
      ]),
    );
    localStorage.setItem(
      "characters",
      JSON.stringify([
        {
          id: "duplicate-work",
          title: "최신 제목",
          characterName: "인물",
          avatar: "preset:two",
          greeting: "새 인사",
          updatedAt: 20,
        },
      ]),
    );
    expect(loadState().works.find((work) => work.id === "duplicate-work")?.title).toBe("최신 제목");
  });

  it("does not overwrite an existing empty works key when no migration or seed is needed", () => {
    localStorage.setItem(STORAGE_KEYS.works, "[]");
    localStorage.setItem(STORAGE_KEYS.seeded, "1");
    loadState();
    expect(localStorage.getItem(STORAGE_KEYS.works)).toBe("[]");
  });

  it("does not inject default samples when an existing works key is empty", () => {
    localStorage.setItem(STORAGE_KEYS.works, "[]");
    const state = loadState();
    expect(state.works.some((work) => work.isSample)).toBe(false);
    expect(localStorage.getItem(STORAGE_KEYS.works)).toBe("[]");
  });

  it("keeps existing work data as-is and does not add default samples on first migration", () => {
    const savedWork = {
      id: "preserved-work",
      title: "사용자 작품",
      characterName: "기존 캐릭터",
      avatar: "data:image/jpeg;base64,abc",
      tagline: "소개 원문",
      greeting: "  첫 인사 원문\n그대로  ",
      publicInfo: "공개 설정",
      systemPrompt: "세계관과 성격 설정",
      tags: ["보존"],
      extraSetting: { detail: "추가 설정" },
      createdByMe: true,
      createdAt: 123,
    };
    localStorage.setItem(STORAGE_KEYS.works, JSON.stringify([savedWork]));

    const state = loadState();
    expect(state.works.find((work) => work.id === savedWork.id)).toMatchObject(savedWork);
    expect(state.works.some((work) => work.isSample)).toBe(false);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.works)!).find((work: { id: string }) => work.id === savedWork.id))
      .toMatchObject(savedWork);
  });

  it("restores a backup over matching IDs and preserves extra work settings", () => {
    const original = loadState().works[0]!;
    actions.saveWork({ ...original, customSetting: "보존해야 하는 설정" } as typeof original);
    const count = actions.restoreWorks({
      exportedAt: "2026-11-14T00:00:00.000Z",
      works: [{ id: original.id, title: "백업에서 복원한 제목", characterName: original.characterName }],
    });
    expect(count).toBe(1);
    expect(actions.getState().works.find((work) => work.id === original.id)).toMatchObject({
      title: "백업에서 복원한 제목",
      greeting: original.greeting,
      avatar: original.avatar,
      systemPrompt: original.systemPrompt,
      customSetting: "보존해야 하는 설정",
    });
  });

  it("uses the character's greeting verbatim as the first message", () => {
    const work = { ...loadState().works[0]!, greeting: "  첫 만남\n\n*원문 그대로*  " };
    expect(startingMessages(work)[0]!.content).toBe(work.greeting);
    const chatId = actions.newChat(work);
    expect(actions.getState().chats[chatId]!.messages[0]!.content).toBe(work.greeting);
  });

  it("deleting a work deletes all of its chats", () => {
    const work = loadState().works[0]!;
    actions.setMessages("c1", work.id, [msg("a")]);
    actions.newChat(work);
    actions.deleteWork(work.id);
    expect(
      chatsForWork(JSON.parse(localStorage.getItem(STORAGE_KEYS.chats)!), work.id),
    ).toHaveLength(0);
  });

  it("moves old one-chat-per-character history into the new format", () => {
    localStorage.setItem(
      STORAGE_KEYS.chatsV1,
      JSON.stringify({ w1: { workId: "w1", messages: [msg("hi")], updatedAt: 5 } }),
    );
    expect(loadState().chats["w1"]).toMatchObject({ id: "w1", workId: "w1" });
  });

  it("keeps the selected key when moving from the old 3-slot settings to one key", () => {
    localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({ apiKeys: [{ key: "a" }, { key: "b" }, { key: "" }], activeKey: 1, model: "m" }),
    );
    expect(loadState().settings.apiKey).toBe("b");
  });

  it("offers the three recommended models with IDs separate from their labels", () => {
    const ids = RECOMMENDED_MODELS.map((m) => m.id);
    expect(ids).toEqual([
      "nvidia/nemotron-3-ultra-550b-a55b:free",
      "google/gemma-4-31b-it:free",
      "nvidia/nemotron-3.5-super-vl:free",
      "openrouter/free",
    ]);
    expect(RECOMMENDED_MODELS.map((m) => m.label)).toEqual([
      "① 기본 추천 (안정적/장문) — nvidia/nemotron-3-ultra-550b-a55b:free",
      "② 감성 문체 (자연스러운 한국어) — google/gemma-4-31b-it:free",
      "③ 빠른 응답 (가벼운 대화) — nvidia/nemotron-3.5-super-vl:free",
      "자동 선택 — OpenRouter Free (openrouter/free)",
    ]);
  });

  it("falls back to the default model when saved blank", () => {
    loadState();
    actions.saveSettings({ apiKey: "k", model: "  " });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.settings)!).model).toBe(DEFAULT_MODEL);
  });
});

describe("create-page draft", () => {
  it("restores typed text after leaving the page", () => {
    writeDraft(draftKey(), {
      ...EMPTY_DRAFT,
      title: "제목",
      greeting: "도입부",
      episodeBody: "후속 이야기",
      imageMode: "upload",
    });
    expect(readDraft(draftKey())).toMatchObject({
      title: "제목",
      greeting: "도입부",
      episodeBody: "후속 이야기",
      imageMode: "upload",
    });
  });
});
