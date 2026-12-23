/**
 * Android back-button handler for Capacitor.
 * - If a modal/dialog is open → close it.
 * - If on home screen → show "한 번 더 누르면 종료" toast, then exit on second press within 2s.
 */

import { App } from "@capacitor/app";

let backPressedOnce = false;
let backTimer: ReturnType<typeof setTimeout> | null = null;

/** Call once at app startup (e.g. in main-spa.tsx or App component useEffect). */
export function initBackHandler() {
  // Only register on native (Capacitor) — skip in browser
  if (!(window as any).Capacitor?.isNativePlatform()) return;

  App.addListener("backButton", ({ canGoBack }) => {
    // If the browser's webview history can go back (modal/sub-page open), just go back
    if (canGoBack) {
      window.history.back();
      return;
    }

    // We're on the root page
    if (backPressedOnce) {
      // Second press within 2 seconds → exit
      if (backTimer) clearTimeout(backTimer);
      App.exitApp();
      return;
    }

    // First press → show toast
    backPressedOnce = true;
    showExitToast();

    backTimer = setTimeout(() => {
      backPressedOnce = false;
      backTimer = null;
    }, 2000);
  });
}

function showExitToast() {
  // Reuse Sonner if loaded, otherwise a lightweight native-style overlay
  const toastEl = document.createElement("div");
  toastEl.textContent = "한 번 더 누르면 앱이 종료됩니다";
  Object.assign(toastEl.style, {
    position: "fixed",
    bottom: "80px",
    left: "50%",
    transform: "translateX(-50%)",
    background: "rgba(30,10,20,0.92)",
    color: "#fff",
    padding: "10px 22px",
    borderRadius: "24px",
    fontSize: "14px",
    zIndex: "99999",
    pointerEvents: "none",
    whiteSpace: "nowrap",
  });
  document.body.appendChild(toastEl);
  setTimeout(() => toastEl.remove(), 2000);
}
