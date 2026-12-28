import type { ChatMessage } from "./store";
import {
  getCharacterAutoMemory,
  getMemoryTracker,
  getWorkAutoMemory,
  saveCharacterAutoMemory,
  saveWorkAutoMemory,
  updateMemoryTracker,
  type CharacterAutoMemory,
  type WorkAutoMemory,
} from "./character-memory";

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

/** 기억 추출 시 최소로 필요한 새로운 메시지 개수 (User+Assistant 왕복 4회) */
export const MIN_NEW_MESSAGES_FOR_EXTRACTION = 8;

interface ExtractionResult {
  characterMemory?: {
    relationshipStatus?: string;
    newPromises?: string[];
    removedPromises?: string[];
    newEvents?: string[];
    newUserPreferences?: string[];
  };
  workMemory?: {
    newSharedEvents?: string[];
    worldState?: string;
  };
}

export function parseExtractionResponse(rawText: string): ExtractionResult | null {
  try {
    // 마크다운 코드블록 제거 후 JSON 파싱
    const clean = rawText
      .replace(/```(?:json)?/gi, "")
      .replace(/```/g, "")
      .trim();
    const parsed = JSON.parse(clean);
    if (parsed && typeof parsed === "object") {
      return parsed as ExtractionResult;
    }
  } catch {
    // JSON 직접 매칭 시도
    const match = rawText.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]) as ExtractionResult;
      } catch {
        return null;
      }
    }
  }
  return null;
}

/**
 * 대화 내역 중 아직 요약되지 않은 새로운 대화 구간을 추출합니다.
 */
export function getUnsummarizedMessages(
  chatId: string,
  messages: ChatMessage[],
): { unsummarized: ChatMessage[]; lastId: string | null } {
  if (!messages || messages.length === 0) {
    return { unsummarized: [], lastId: null };
  }

  const tracker = getMemoryTracker(chatId);
  const lastId = tracker.lastSummarizedMessageId;

  if (!lastId) {
    // 최초 요약: 전체 메시지 대상
    return {
      unsummarized: messages,
      lastId: messages[messages.length - 1]?.id ?? null,
    };
  }

  const lastIndex = messages.findIndex((m) => m.id === lastId);
  if (lastIndex === -1) {
    // 이전 메시지 ID를 찾을 수 없는 경우(대화방 초기화 등): 전체 대상
    return {
      unsummarized: messages,
      lastId: messages[messages.length - 1]?.id ?? null,
    };
  }

  const slice = messages.slice(lastIndex + 1);
  return {
    unsummarized: slice,
    lastId: slice.length > 0 ? slice[slice.length - 1]?.id ?? null : lastId,
  };
}

/**
 * OpenRouter를 통해 중요 사건과 약속, 관계 변화를 비동기로 추출하고 기억을 갱신합니다.
 * - 추출 성공 시에만 트래커의 lastSummarizedMessageId가 업데이트됩니다.
 * - 실패 시 에러를 기록하고 다음 턴에 다시 시도하도록 포인터를 유지합니다.
 */
export async function extractAndStoreMemory(params: {
  chatId: string;
  workId: string;
  characterName: string;
  messages: ChatMessage[];
  apiKey: string;
  model: string;
  signal?: AbortSignal;
}): Promise<boolean> {
  const { chatId, workId, characterName, messages, apiKey, model, signal } = params;
  if (!apiKey || !characterName.trim()) return false;

  const { unsummarized, lastId } = getUnsummarizedMessages(chatId, messages);
  if (unsummarized.length < MIN_NEW_MESSAGES_FOR_EXTRACTION || !lastId) {
    return false;
  }

  const existingCharMem = getCharacterAutoMemory(workId, characterName);
  const existingWorkMem = getWorkAutoMemory(workId);

  const systemInstruction = [
    `당신은 로맨스 스토리의 기억 관리자입니다.`,
    `등장인물 '${characterName}'와 사용자 사이의 최근 대화를 분석하여 장기 기억할 핵심 내용을 JSON으로 추출하세요.`,
    ``,
    `[추출 및 갱신 지침 - 절대 준수]`,
    `0. 캐릭터의 숨겨진 비밀, 반전 설정, 스포일러가 될 수 있는 내용은 절대 기록하지 않는다. 오직 사용자와 함께 경험한 사건, 확정된 호칭, 확인된 관계 변화만 간결한 한국어 문장으로 기록한다.`,
    `1. 캐릭터별 기억 (현재 대화 중인 '${characterName}'와 사용자 사이의 개인적 관계 및 약속):`,
    `   - relationshipStatus: 현재 두 사람의 관계 상태 요약 (예: "서로 호감을 확인한 연인", "서먹한 짝사랑")`,
    `   - newPromises: 새로 확정된 미래 약속/다짐 문자열 배열 (사소한 일회성 잡담 제외)`,
    `   - removedPromises: 이미 완료되었거나 취소된 약속 문자열 배열 (기존 약속에서 제거할 항목)`,
    `   - newEvents: 두 사람이 함께 겪은 감정적/중요 사건 배열 (최대 3개 이내로 간결히 요약)`,
    `   - newUserPreferences: 사용자가 직접 밝힌 취향/성향 배열 (예: "비 오는 날을 좋아함", "단 음식을 즐김"). 단, 비밀번호, 실명 계좌, 현실 민감정보 등은 절대 저장하지 마세요.`,
    `2. 작품 공통 기억 (세계관이나 모든 등장인물에 영향을 미치는 배경 사건):`,
    `   - newSharedEvents: 세계관 차원의 중요 사건 (예: "도서관에 화재 발생", "가문 간 동맹 체결")`,
    `   - worldState: 세계관의 현재 전반적 분위기나 변화`,
    `3. 사소한 인사, 반복 대화, 일시적 잡담은 저장하지 마세요.`,
    `4. 응답은 반드시 다른 설명 없이 오직 유효한 JSON 형식 하나만 반환하세요:`,
    `{`,
    `  "characterMemory": {`,
    `    "relationshipStatus": "...",`,
    `    "newPromises": ["..."],`,
    `    "removedPromises": ["..."],`,
    `    "newEvents": ["..."],`,
    `    "newUserPreferences": ["..."]`,
    `  },`,
    `  "workMemory": {`,
    `    "newSharedEvents": ["..."],`,
    `    "worldState": "..."`,
    `  }`,
    `}`,
  ].join("\n");

  const conversationText = unsummarized
    .map((m) => `${m.role === "assistant" ? characterName : "사용자"}: ${m.content}`)
    .join("\n");

  const userPrompt = [
    `[현재 저장된 '${characterName}' 기억]`,
    existingCharMem ? JSON.stringify(existingCharMem, null, 2) : "없음 (최초 대화)",
    ``,
    `[새로 발생한 대화 내역]`,
    conversationText,
  ].join("\n");

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "https://velvet-night.local",
        "X-Title": "Dear Nine Memory Extractor",
      },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          { role: "system", content: systemInstruction },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!res.ok) return false;
    const json = await res.json();
    const rawContent = json?.choices?.[0]?.message?.content;
    if (!rawContent) return false;

    const result = parseExtractionResponse(rawContent);
    if (!result) return false;

    // 1. 캐릭터별 기억 병합 및 저장
    if (result.characterMemory) {
      const cm = result.characterMemory;
      const prevPromises = existingCharMem?.promises ?? [];
      const removedSet = new Set(cm.removedPromises ?? []);
      const keptPromises = prevPromises.filter((p) => !removedSet.has(p));
      const mergedPromises = Array.from(new Set([...keptPromises, ...(cm.newPromises ?? [])])).slice(-10);

      const mergedEvents = Array.from(
        new Set([...(existingCharMem?.keyEvents ?? []), ...(cm.newEvents ?? [])]),
      ).slice(-15);

      const mergedPrefs = Array.from(
        new Set([...(existingCharMem?.userPreferences ?? []), ...(cm.newUserPreferences ?? [])]),
      ).slice(-10);

      const updatedCharMem: CharacterAutoMemory = {
        workId,
        characterName,
        relationshipStatus: cm.relationshipStatus?.trim() || existingCharMem?.relationshipStatus || "대화를 시작한 관계",
        promises: mergedPromises,
        keyEvents: mergedEvents,
        userPreferences: mergedPrefs,
        lastUpdated: Date.now(),
      };

      saveCharacterAutoMemory(workId, characterName, updatedCharMem);
    }

    // 2. 작품 공통 기억 병합 및 저장
    if (result.workMemory) {
      const wm = result.workMemory;
      const mergedShared = Array.from(
        new Set([...(existingWorkMem?.sharedEvents ?? []), ...(wm.newSharedEvents ?? [])]),
      ).slice(-15);

      const updatedWorkMem: WorkAutoMemory = {
        workId,
        sharedEvents: mergedShared,
        worldState: wm.worldState?.trim() || existingWorkMem?.worldState || "",
        lastUpdated: Date.now(),
      };

      saveWorkAutoMemory(workId, updatedWorkMem);
    }

    // 3. 저장이 모두 성공한 시점에만 트래커 포인터 갱신
    updateMemoryTracker(chatId, lastId, unsummarized.length);
    return true;
  } catch (error) {
    console.warn("Memory extraction failed, tracker pointer maintained for retry.", error);
    return false;
  }
}
