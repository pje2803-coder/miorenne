import { Link, useRouterState } from "@tanstack/react-router";
import { Compass, MessageCircleHeart, MoonStar, PenLine, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/", label: "탐색하기", icon: Compass },
  { to: "/chats", label: "채팅하기", icon: MessageCircleHeart },
  { to: "/readings", label: "타로·리딩", icon: MoonStar },
  { to: "/create", label: "창작하기", icon: PenLine },
  { to: "/my", label: "마이페이지", icon: UserRound },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname.startsWith("/chat/")) return null;
  if (pathname.startsWith("/work/")) return null;

  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-border bg-nav backdrop-blur-xl pb-safe"
    >
      <ul className="grid grid-cols-5">
        {TABS.map(({ to, label, icon: Icon }) => {
          const active =
            to === "/"
              ? pathname === "/"
              : pathname === to ||
                pathname.startsWith(`${to}/`) ||
                (to === "/create" && pathname.startsWith("/edit/"));
          const contents = (
            <>
              {active && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-gradient-rose shadow-rose" />
              )}
              <Icon className="size-[22px]" strokeWidth={active ? 2.2 : 1.7} />
              {label}
            </>
          );
          const className = cn(
            "relative flex h-16 flex-col items-center justify-center gap-1 px-0.5 text-center text-[9px] font-medium leading-tight transition-colors sm:text-[11px]",
            active ? "text-rose-glow" : "text-muted-foreground hover:text-foreground",
          );
          return (
            <li key={to}>
              {to === "/readings" ? (
                <a href={to} aria-current={active ? "page" : undefined} className={className}>
                  {contents}
                </a>
              ) : (
                <Link to={to} className={className}>
                  {contents}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
