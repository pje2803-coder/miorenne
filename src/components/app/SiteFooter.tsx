import { useRouterState } from "@tanstack/react-router";

/**
 * Slim site-wide footer with the legal links reviewers and users look for.
 * Hidden wherever the bottom nav is hidden (chat and work detail pages).
 */
export function SiteFooter() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname.startsWith("/chat/")) return null;
  if (pathname.startsWith("/work/")) return null;

  return (
    <footer className="fixed inset-x-0 bottom-16 z-40 mx-auto max-w-md pb-1 text-center">
      <nav aria-label="법적 고지" className="flex justify-center gap-3 text-[10px] text-muted-foreground/80">
        <a href="/terms" className="hover:text-foreground transition-colors">이용약관</a>
        <span aria-hidden>·</span>
        <a href="/privacy" className="hover:text-foreground transition-colors">개인정보처리방침</a>
        <span aria-hidden>·</span>
        <a href="/policy" className="hover:text-foreground transition-colors">운영정책</a>
      </nav>
    </footer>
  );
}
