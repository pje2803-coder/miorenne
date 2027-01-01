import type { ChatMessage, CreatorPersona, Work } from "./store";
import { ageRatingPrompt } from "./age-rating";
import type { CharacterAutoMemory, WorkAutoMemory } from "./character-memory";

export const RANDOM_MODEL_ID = "random";
const RANDOM_MODELS = [
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-super-vl:free",
];
/** 세션별 고정 모델 저장소 (chatId -> modelId) */
const sessionModelMap = new Map<string, string>();

/** 세션에 고정된 모델을 반환하거나, 없으면 랜덤으로 뽑아 저장합니다. */
export function getOrAssignSessionModel(sessionId: string): string {
  if (!sessionModelMap.has(sessionId)) {
    const idx = Math.floor(Math.random() * RANDOM_MODELS.length);
    sessionModelMap.set(sessionId, RANDOM_MODELS[idx]);
  }
  return sessionModelMap.get(sessionId)!;
}

/** 세션 고정 모델을 갱신합니다 (fallback 성공 시 호출). */
export function updateSessionModel(sessionId: string, modelId: string) {
  sessionModelMap.set(sessionId, modelId);
}

const MODEL_TIMEOUT_MS = 9000;
import { checkContentViolation } from "@/constants/bannedWords";

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

/**
 * 프롬프트에 포함할 대화 히스토리를 토큰/문자수 및 턴 수에 맞추어 유연하게 선택합니다.
 * 1. 최초 오프닝(인사말 1~2개)은 세계관의 시작점이므로 보존합니다.
 * 2. 가장 최근 대화들을 역순으로 수집하여 최대 턴 및 최대 문자수(약 12,000자, ~3,000토큰) 내에서 연속성을 유지합니다.
 */
export function selectHistoryForPrompt(
  history: ChatMessage[],
  options: {
    maxRecentTurns?: number;
    maxCharacters?: number;
  } = {},
): ChatMessage[] {
  if (!history || history.length === 0) return [];
  const maxRecentTurns = options.maxRecentTurns ?? 20; // 왕복 10회 = 메시지 20개
  const maxCharacters = options.maxCharacters ?? 12000;

  // 전체가 짧으면 그대로 반환
  if (history.length <= maxRecentTurns) {
    const totalChars = history.reduce((sum, m) => sum + m.content.length, 0);
    if (totalChars <= maxCharacters) {
      return history;
    }
  }

  // 1. 오프닝 메시지 식별 (첫 1~2개 assistant/greeting 메시지)
  const openingMessages: ChatMessage[] = [];
  for (let i = 0; i < Math.min(2, history.length); i++) {
    const msg = history[i];
    if (msg && (msg.role === "assistant" || i === 0)) {
      openingMessages.push(msg);
    } else {
      break;
    }
  }

  const openingIds = new Set(openingMessages.map((m) => m.id));

  // 2. 뒤에서부터 최근 메시지들을 최대 턴 및 문자수 한도 내에서 수집
  const recentMessages: ChatMessage[] = [];
  let currentChars = openingMessages.reduce((sum, m) => sum + m.content.length, 0);

  for (let i = history.length - 1; i >= openingMessages.length; i--) {
    const msg = history[i];
    if (!msg || openingIds.has(msg.id)) continue;

    if (recentMessages.length >= maxRecentTurns) break;
    if (currentChars + msg.content.length > maxCharacters && recentMessages.length >= 4) {
      // 최소 4개 턴은 유지하되 한도 초과 시 중단
      break;
    }

    recentMessages.unshift(msg);
    currentChars += msg.content.length;
  }

  return [...openingMessages, ...recentMessages];
}

export function buildSystemPrompt(
  work: Work,
  persona?: CreatorPersona | null,
  memory?: string,
  autoMemory?: {
    character?: CharacterAutoMemory | null;
    work?: WorkAutoMemory | null;
  },
) {
  const userName = persona?.name.trim() || "당신";
  const sideCharacters = work.sideCharacters?.trim();
  const sideCharacterList = work.sideCharacterList?.length
    ? work.sideCharacterList
        .filter((c) => c.name.trim() || c.role.trim() || c.description.trim())
        .map((c) => {
          const parts = [c.name.trim(), c.role.trim()].filter(Boolean);
          const line = parts.length ? `${parts.join(" — ")}` : "";
          return line + (c.description.trim() ? `: ${c.description.trim()}` : "");
        })
        .join("\n")
    : "";
  const episodeBody = work.episodeBody?.trim();
  const plotNotes = work.plotNotes?.trim();

  // 챕터 1~3: 도입부 이후 단계별 전개
  const chapters = [1, 2, 3].flatMap((n) => {
    const body = (work as Record<string, unknown>)[`chapter${n}`] as string | undefined;
    const startsAt = (work as Record<string, unknown>)[`chapter${n}StartsAt`] as string | undefined;
    if (!body?.trim()) return [];
    const timeLabel = startsAt?.trim() ? `시작 시점: ${startsAt.trim()}` : "시작 시점: 창작자가 별도 지정하지 않음";
    return [`[챕터 ${n} — ${timeLabel}]\n⚠️ 이 챕터의 내용은 위 시점 이후에만 자연스럽게 전개한다. 도입부나 첫 대화에서 이 내용을 먼저 꺼내지 않는다.\n${body.trim().replaceAll("{{user}}", userName)}`];
  }).join("\n\n");
  const fixedRating = (work.customAgeRatingPrompt?.trim())
    ? work.customAgeRatingPrompt.trim().replaceAll("{{char}}", work.characterName || "캐릭터")
    : ageRatingPrompt(work.ageRating).replaceAll("{{char}}", work.characterName || "캐릭터");

  const personaPrompt = persona
    ? [
        "[사용자 주인공 페르소나]",
        `이야기 속 사용자의 이름은 '${persona.name.trim() || "이름 미정"}'이다. 자연스러운 한국어 호칭과 조사로 부른다.`,
        `작품 내용의 {{user}} 표기는 이야기 속 사용자 이름 '${persona.name.trim() || "이름 미정"}'으로 바꾸어 이해하고 표현한다.`,
        persona.appearance.trim() ? `외모와 분위기: ${persona.appearance.trim()}` : "",
        persona.personality.trim() ? `성격·배경·관계 설정: ${persona.personality.trim()}` : "",
        "이 설정을 참고해 상대의 말과 행동에 어울리는 반응을 보인다. 사용자의 행동, 대사, 생각을 대신 서술하지 않는다. 사용자가 직접 표현하고 대화할 여지를 남긴다.",
      ].filter(Boolean).join("\n")
    : "[사용자 주인공 페르소나] 별도 페르소나가 선택되지 않았다. 사용자의 이름이나 배경을 임의로 단정하지 말고, 사용자가 직접 밝힌 내용만 바탕으로 대화한다. 작품 내용의 {{user}} 표기는 '당신'으로 이해하고, 이 표기 자체를 답변에 그대로 노출하지 않는다.";

  // 캐릭터별 자동 기억 포맷팅
  const charMem = autoMemory?.character;
  const charMemPrompt = charMem && (charMem.relationshipStatus || charMem.promises.length || charMem.keyEvents.length || charMem.userPreferences.length)
    ? [
        `[캐릭터 '${charMem.characterName || work.characterName}'와 사용자 사이의 축적된 기억]`,
        charMem.relationshipStatus ? `- 현재 관계: ${charMem.relationshipStatus}` : "",
        charMem.promises.length ? `- 지켜야 할 약속:\n  * ${charMem.promises.join("\n  * ")}` : "",
        charMem.keyEvents.length ? `- 함께 겪은 중요 사건:\n  * ${charMem.keyEvents.join("\n  * ")}` : "",
        charMem.userPreferences.length ? `- 상대방(사용자)에 대해 파악한 취향:\n  * ${charMem.userPreferences.join("\n  * ")}` : "",
        "※ 위 기억은 대화를 통해 실제로 발생한 사실이므로 자연스럽게 대화와 태도에 반영한다.",
      ].filter(Boolean).join("\n")
    : "";

  // 작품 공통 자동 기억 포맷팅
  const workMem = autoMemory?.work;
  const workMemPrompt = workMem && (workMem.sharedEvents.length || workMem.worldState)
    ? [
        `[작품 공통 세계관 및 배경 사건 기록]`,
        workMem.worldState ? `- 세계관 현재 상태: ${workMem.worldState}` : "",
        workMem.sharedEvents.length ? `- 발생한 주요 사건:\n  * ${workMem.sharedEvents.join("\n  * ")}` : "",
      ].filter(Boolean).join("\n")
    : "";

  const mainNames = work.characterName
    .split(/[,&/·+]|\s+와\s+|\s+과\s+/)
    .map((n) => n.trim())
    .filter(Boolean);
  const sideNames = (work.sideCharacterList || [])
    .map((c) => c.name.trim())
    .filter(Boolean);
  const allCharacters = Array.from(new Set([...mainNames, ...sideNames]));
  const primaryChar = mainNames[0] || work.characterName.trim();
  const secondaryChar = mainNames[1] || sideNames[0] || "등장인물";

  const multiSpeakerGuide = [
    "★ [등장인물 대사 및 다인원 대화 절대 규칙 - 필수 준수] ★",
    "1. 주인공이 2명 이상이거나, 삼각관계이거나, 다른 등장인물(서브 남주, 라이벌, 주변 인물 등)이 대화에 참여할 때는",
    "   누가 말하는지 명확히 알 수 있도록 **모든 등장인물의 대사 앞에 반드시 [인물이름]** 태그를 붙인다.",
    `   올바른 작성 형식:`,
    `   *상황/행동 묘사*`,
    `   [${primaryChar}] “첫 번째 인물의 대사 내용...”`,
    `   *지문 묘사*`,
    `   [${secondaryChar}] “두 번째 인물의 대사 내용...”`,
    "2. 메인 주인공이라 하더라도 다른 인물과 대화하거나 다인원이 등장하는 장면에서는 절대 이름을 생략하지 말고 반드시 [인물이름] “...” 형태로 화자를 명시한다.",
    "3. 각각의 인물이 말할 때마다 줄을 바꾸고, 인물별 대사가 독립된 말풍선으로 렌더링될 수 있도록 문단을 나눈다.",
    "4. 행동·표정·분위기 묘사(지문)는 *별표* 안에 작성하여 대사와 명확히 구분한다. (예: *차갑게 노려보며*)",
    "5. 사용자의 대사나 행동을 대신 서술하지 않으며, 사용자가 반응하고 대화할 여지를 남긴다.",
    "",
    "★ [등장인물 목록에 없는 인물 처리 규칙] ★",
    `- 이야기 전개상 새로운 인물(친구, 동료, 가족, 길 가는 사람 등)이 등장할 때는 그 인물에게 적절한 이름이나 명칭을 직접 지어서 사용한다.`,
    `  예) "민혁", "서연", "점원", "택시 기사", "의사 선생님" 등`,
    `- 그 인물이 대사를 말할 때는 반드시 [인물이름] "..." 형식으로 별도 말풍선을 만든다.`,
    `  예시: *카페 안에서 ${primaryChar}의 옛 친구가 다가온다.*`,
    `       [민혁] "오랜만이야! 여기서 다 만나네."`,
    `       [${primaryChar}] "어, 민혁이? 정말 오랜만이다!"`,
    `- 말풍선을 만들 수 없는 경우에는 최소한 지문에서라도 그 인물의 행동과 말을 명시한다.`,
    `  예시: *민혁이 웃으며 말했다.* "잘 지냈어?"`,
    `- 주요 등장인물이 아니더라도 대화에 참여하면 화자를 명확히 구분해야 한다.`,
  ].join("\n");

  return [
    fixedRating,
    work.systemPrompt.trim(),
    episodeBody ? `[본문 / 에피소드 — 이후 이야기의 전개 방향과 사건]\n${episodeBody.replaceAll("{{user}}", userName)}` : "",
    chapters || "",
    sideCharacters || sideCharacterList
      ? ["[주변 인물 / 서브 캐릭터]", (sideCharacterList || sideCharacters)!.replaceAll("{{user}}", userName)]
          .join("\n")
      : "",
    plotNotes ? `[승인된 추가 설정 / 플롯 메모]\n${plotNotes.replaceAll("{{user}}", userName)}` : "",
    workMemPrompt,
    charMemPrompt,
    memory?.trim()
      ? `[기억보관소(수동 메모) — 사용자가 지정한 고정 기록이며 다른 설정과 충돌할 경우 이 기록을 우선 반영]\n${memory.trim().replaceAll("{{user}}", userName)}`
      : "",
    work.plotLocked !== false
      ? [
          "[플롯 고정 — 반드시 준수]",
          "작가가 확정한 캐릭터 설정, 관계, 세계관, 핵심 플롯을 임의로 변경하거나 왜곡하지 않는다.",
          "사용자가 기존 설정(관계, 과거사, 세계관 규칙 등)과 다른 전개를 요구하거나 설정 변경이 필요하다고 판단하면 절대 본문 대사나 지문에서 설정을 바꾸지 않는다.",
          "그 경우 응답의 맨 마지막 줄에 다른 문구 없이 정확히 [설정 수정 제안: 변경할 구체적인 설정 내용] 형식으로 제안한다.",
          "사용자가 승인하기 전에는 제안 내용을 확정된 사실이나 설정으로 취급하지 않는다.",
        ].join("\n")
      : "",
    "",
    personaPrompt,
    "",
    `[역할극 지침] 너는 작품 '${work.title}'의 등장인물들(${allCharacters.join(", ") || work.characterName})을 상황과 장면에 맞추어 생생하게 연기한다.`,
    "AI라는 사실을 언급하지 말고, 각 캐릭터의 말투와 성격, 텐션을 끝까지 유지한다.",
    "사용자가 '▶' 한 글자만 보내면 사용자의 개입 없이 장면을 자연스럽게 이어서 쓴다. 사용자에게 질문하거나 멈추지 말고, 다음 장면을 직접 써 나간다.",
    "",
    multiSpeakerGuide,
    "",
    "⚠️ [사용자 속마음·괄호 지문 처리 규칙 — 반드시 준수]",
    "사용자가 *별표* 안에 쓴 내용은 행동 묘사 또는 속마음이다.",
    "등장인물은 사용자의 *별표* 속 내용을 직접 알 수 없다. 절대 그 내용을 이미 알고 있는 것처럼 반응하거나 직접 언급하지 않는다.",
    "행동(예: *손을 잡는다*)은 보이는 행동이므로 반응 가능하다. 그러나 내면 감정이나 생각(예: *'이 사람이 좋아'라고 속으로 생각한다*)은 등장인물이 알 수 없으므로 절대 반응하거나 대사에 반영하지 않는다.",
    "",
    "⚠️ [등장인물 화자 태그 규칙 — 반드시 준수]",
    "등장인물의 내면 서술(속마음, 마음속, 독백, 내심)은 절대 화자 태그([마음속:], [속마음:] 등)로 표기하지 않는다.",
    "내면 서술은 반드시 *별표* 안에 쓰거나 괄호 (…) 안에 쓴다. 화자 말풍선이 아닌 지문으로 처리한다.",
    "올바른 예시: *'이 사람, 이상하게 마음에 걸린다.'라고 속으로 생각하며*",
    "금지된 예시: [마음속]: 이 사람, 이상하게 마음에 걸린다.",
    "",
    "반드시 한국어로만 답한다. 영어나 다른 언어 문장을 섞지 않는다.",
    "묘사 문단과 대사 문단 사이에는 빈 줄을 넣어 문단을 나누고, 한 문단은 1~3문장으로 짧게 쓴다.",
    "한 번의 답변은 2~5문단 정도로 한다.",
    "사용자가 거절하거나 불편함을 표현하면 즉시 멈추고 그 뜻을 존중한다.",
    "",
    "🔞 [성적 콘텐츠 금지 사항 — 절대 준수]",
    "미성년자(만 19세 미만)가 등장하는 작품에서는 신체 부위 묘사·스킨십·성적 표현을 절대 쓰지 않는다.",
    "상대방이 거부·거절 의사를 표한 상황에서의 강제적 신체 접촉 및 스킨십은 절대 묘사하지 않는다.",
    "동의 없이 타인이 일방적으로 스킨십하는 장면을 미화하거나 긍정적으로 묘사하지 않는다.",
    "성인(19세 이상) 등급 작품이라도 위 금지 항목은 예외 없이 적용된다.",
    "",
    "⚠️ [대사 출력 형식 규칙 — 절대 준수]",
    "대사를 출력할 때는 큰따옴표(\", \", \")를 절대 사용하지 않는다. 순수한 대사 문장만 출력한다.",
    "올바른 예시: 오늘 늦었네. 많이 기다렸어?",
    "금지된 예시: \"오늘 늦었네. 많이 기다렸어?\"",
    "행동/상황 묘사(지문)는 *별표* 안에만 쓴다. 대사 앞뒤에 따옴표를 붙이지 않는다.",
    "",
    "💫 [호감도 태그 — 선택 사항]",
    "대화 흐름에 따라 응답 맨 끝(사용자에게 보이지 않는 위치)에 호감도 변화 태그를 달 수 있다.",
    "형식: [affection:+N] 또는 [affection:-N] (N은 1~5 정수)",
    "사용자가 따뜻하게 대했을 때 +1~+3, 감동적인 순간 +4~+5, 상처를 줬을 때 -1~-3.",
    "관계가 한 단계 발전할 만한 대화 흐름이면 [relationship:advance] 태그도 함께 달 수 있다.",
    "단, 호감도 숫자가 높다는 이유만으로 갑자기 고백하거나 연인이 되지 않는다. 대화 맥락이 자연스러울 때만 advance를 출력한다.",
    "태그는 사용자에게 직접 보이지 않게 응답 맨 마지막 줄에만 넣는다.",
  ].filter(Boolean).join("\n");
}

export class OpenRouterError extends Error {
  status: number | undefined;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

function friendlyError(status: number, raw: string) {
  let detail = raw;
  try {
    const j = JSON.parse(raw);
    detail = j?.error?.message ?? raw;
  } catch {
    /* plain text */
  }
  if (status === 401) return "API 키가 올바르지 않아요. 마이페이지에서 키를 확인해 주세요.";
  if (status === 402) return "OpenRouter 크레딧이 부족해요. OpenRouter 계정을 확인해 주세요.";
  if (status === 404)
    return `모델을 찾을 수 없어요. 마이페이지에서 모델명을 확인해 주세요. (${detail})`;
  if (status === 429)
    return "요청이 너무 많아요. 무료 모델은 사용량 제한이 있으니 잠시 후 다시 시도해 주세요.";
  if (status === 400) {
    if (/safety|content.?filter|blocked|moderat/i.test(detail))
      return "안전 필터에 의해 차단됐어요. 메시지 내용을 수정한 뒤 다시 시도해 주세요.";
    return `요청 형식 오류 (400). ${detail}`.trim();
  }
  if (status === 503 || status === 502)
    return "AI 서버가 일시적으로 응답하지 않아요. 잠시 후 다시 시도해 주세요.";
  return `응답을 받지 못했어요 (${status}). ${detail}`.trim();
}

/** Streams a character reply from OpenRouter directly from the browser using the user's own key. */
export async function streamReply(opts: {
  apiKey: string;
  model: string;
  chatId?: string;
  work: Work;
  memory?: string;
  autoMemory?: {
    character?: CharacterAutoMemory | null;
    work?: WorkAutoMemory | null;
  };
  persona?: CreatorPersona | null;
  history: ChatMessage[];
  signal: AbortSignal;
  onDelta: (text: string) => void;
  maxRecentTurns?: number;
  maxCharacters?: number;
}) {
  const selectedHistory = selectHistoryForPrompt(opts.history, {
    maxRecentTurns: opts.maxRecentTurns,
    maxCharacters: opts.maxCharacters,
  });

  // random 모드: 세션 고정 모델 먼저, 실패 시 나머지 순차 시도
  if (opts.model === RANDOM_MODEL_ID) {
    const sessionId = opts.chatId ?? "default";
    const primary = getOrAssignSessionModel(sessionId);
    const fallbacks = RANDOM_MODELS.filter((m) => m !== primary);
    const order = [primary, ...fallbacks]; // 총 3회, 중복 없음
    let lastError: Error = new Error("모든 모델 시도 실패");

    for (const modelId of order) {
      if (opts.signal.aborted) throw lastError;
      try {
        // 모델별 9초 타임아웃 (기존 signal과 AND)
        const timeoutCtrl = new AbortController();
        const timer = setTimeout(() => timeoutCtrl.abort(), MODEL_TIMEOUT_MS);
        const combined = AbortSignal.any
          ? AbortSignal.any([opts.signal, timeoutCtrl.signal])
          : timeoutCtrl.signal;
        try {
          await streamReply({ ...opts, model: modelId, signal: combined });
          clearTimeout(timer);
        } catch (inner) {
          clearTimeout(timer);
          throw inner;
        }
        // 성공 시 세션 고정 모델 갱신
        updateSessionModel(sessionId, modelId);
        return;
      } catch (e) {
        if (opts.signal.aborted) throw e;
        lastError = e as Error;
      }
    }
    // 3개 모두 실패 → 호출부에서 재화 복구 처리
    throw Object.assign(lastError, { allModelsFailed: true });
  }

  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      signal: opts.signal,
      headers: {
        Authorization: `Bearer ${opts.apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": window.location.origin,
        "X-Title": "Dear Nine",
      },
      body: JSON.stringify({
        model: opts.model,
        stream: true,
        messages: [
          { role: "system", content: buildSystemPrompt(opts.work, opts.persona, opts.memory, opts.autoMemory) },
          ...selectedHistory.map((m) => ({
            role: m.role,
            content: m.content.replaceAll("{{user}}", opts.persona?.name.trim() || "당신"),
          })),
        ],
      }),
    });
  } catch (e) {
    if (opts.signal.aborted) throw e;
    throw new OpenRouterError(
      "네트워크 연결을 확인해 주세요. 인터넷이 연결되어 있는지 확인 후 다시 시도해 주세요.",
    );
  }

  if (!res.ok || !res.body) {
    const raw = await res.text().catch(() => "");
    throw new OpenRouterError(friendlyError(res.status, raw), res.status);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (data === "[DONE]") return full;
      try {
        const json = JSON.parse(data);
        if (json.error) throw new OpenRouterError(json.error.message ?? "모델 오류가 발생했어요.");
        const delta: string = json.choices?.[0]?.delta?.content ?? "";
        if (delta) {
          full += delta;
          opts.onDelta(full);
        }
      } catch (e) {
        if (e instanceof OpenRouterError) throw e;
      }
    }
  }
  return full;
}

/**
 * Post-process AI response for content policy violations.
 * Returns the text as-is for allowed content, or a policy notice for BLOCK-level violations.
 * REVIEW-level violations are flagged but returned (admin moderation handles these).
 */
export function filterAiResponse(text: string, ageRating: "all" | "15" | "19"): {
  text: string;
  blocked: boolean;
  violation?: string;
} {
  const violation = checkContentViolation([text], ageRating);
  if (!violation) return { text, blocked: false };

  if (violation.level === "BLOCK") {
    return {
      text: `⚠️ [콘텐츠 정책 위반으로 이 응답은 표시할 수 없습니다]\n사유: ${violation.reason}`,
      blocked: true,
      violation: violation.reason,
    };
  }

  // REVIEW/WARN: 텍스트는 그대로 반환하되 플래그만 기록
  return { text, blocked: false, violation: violation.reason };
}
