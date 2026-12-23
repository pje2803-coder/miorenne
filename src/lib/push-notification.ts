/**
 * 웹 푸시 알림 & 선톡 스케줄러
 *
 * - 20시간 이상 미접속 시 알림 발송
 * - 실제 서버 푸시(Web Push Protocol)는 외부 서버 없이 불가.
 *   현재는 localStorage 기반 타이머로 "앱이 열려 있을 때" 알림을 보여준다.
 *   실제 백그라운드 선톡을 원하면 Vercel Edge Function + VAPID 연동이 필요.
 */

const LAST_SEEN_KEY = "velvet.lastSeen.v1";
const PUSH_OPT_IN_KEY = "velvet.pushOptIn.v1";
const IDLE_MS = 20 * 60 * 60 * 1000; // 20시간

/** Service Worker 등록 */
export async function registerSW(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch {
    // ignore
  }
}

/** 현재 접속 시각 기록 */
export function recordLastSeen(): void {
  try { localStorage.setItem(LAST_SEEN_KEY, String(Date.now())); } catch { /* noop */ }
}

/** 마지막 접속 이후 20시간 이상 지났는지 */
export function isLongAbsent(): boolean {
  try {
    const v = localStorage.getItem(LAST_SEEN_KEY);
    if (!v) return false;
    return Date.now() - Number(v) >= IDLE_MS;
  } catch { return false; }
}

/** 푸시 알림 수신 동의 여부 */
export function isPushOptIn(): boolean {
  return localStorage.getItem(PUSH_OPT_IN_KEY) === "1";
}

/** 동의 저장 */
export function savePushOptIn(on: boolean): void {
  try { localStorage.setItem(PUSH_OPT_IN_KEY, on ? "1" : "0"); } catch { /* noop */ }
}

/** 알림 권한 요청 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  const result = await Notification.requestPermission();
  return result === "granted";
}

/** 선톡 알림 발송 (브라우저 Notification API — 앱 열려 있거나 SW 활성 시) */
export function sendProactiveNotification(characterName: string, message: string): void {
  if (Notification.permission !== "granted") return;
  new Notification(`${characterName}에게서 메시지가 왔어요 💌`, {
    body: message,
    icon: "/favicon.ico",
    tag: "blue-rose-proactive",
  });
}

/** PWA 설치 안내 — 이미 standalone이면 false */
export function needsPwaInstallPrompt(): boolean {
  return window.matchMedia("(display-mode: browser)").matches;
}
