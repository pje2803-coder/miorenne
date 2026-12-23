import { useRef } from "react";
import { toast } from "sonner";

function legacyCopy(text: string) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand("copy");
  ta.remove();
  return ok;
}

/** Copies text, falling back to the old copy command where the Clipboard API is blocked. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      return legacyCopy(text);
    } catch {
      return false;
    }
  }
}

export function notifyCopied(ok: boolean) {
  if (ok) toast("메시지가 복사되었습니다.", { position: "bottom-center", duration: 1600 });
  else toast.error("복사하지 못했어요. 다시 시도해 주세요.", { position: "bottom-center" });
}

export const LONG_PRESS_MS = 500;

/**
 * Touch long-press (≥0.5s) copies the whole message instead of starting a text selection.
 * If the browser refuses to copy mid-press, it retries on release (a guaranteed user gesture).
 */
export function useLongPressCopy(getText: () => string) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const retryOnRelease = useRef(false);

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    start.current = null;
  };

  return {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0];
      if (!t || e.touches.length > 1) return cancel();
      start.current = { x: t.clientX, y: t.clientY };
      retryOnRelease.current = false;
      timer.current = setTimeout(async () => {
        timer.current = null;
        navigator.vibrate?.(12);
        try {
          await navigator.clipboard.writeText(getText());
          notifyCopied(true);
        } catch {
          retryOnRelease.current = true;
        }
      }, LONG_PRESS_MS);
    },
    onTouchMove: (e: React.TouchEvent) => {
      const t = e.touches[0];
      if (!t || !start.current) return;
      if (Math.abs(t.clientX - start.current.x) > 10 || Math.abs(t.clientY - start.current.y) > 10)
        cancel(); // scrolling, not pressing
    },
    onTouchEnd: () => {
      cancel();
      if (retryOnRelease.current) {
        retryOnRelease.current = false;
        void copyText(getText()).then(notifyCopied);
      }
    },
    onTouchCancel: cancel,
    onContextMenu: (e: React.MouseEvent) => {
      // Stop the phone's own long-press menu / selection handles.
      if (window.matchMedia("(hover: none)").matches) e.preventDefault();
    },
  };
}
