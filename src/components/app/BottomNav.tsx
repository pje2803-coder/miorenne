import { Compass, MessageCircleHeart, PenLine, UserRound } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/",       label: "탐색", icon: Compass },
  { to: "/chats",  label: "대화", icon: MessageCircleHeart },
  { to: "/create", label: "창작", icon: PenLine },
  { to: "/my",     label: "마이", icon: UserRound },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname.startsWith("/chat/")) return null;
  if (pathname.startsWith("/work/")) return null;

  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-2xl border-t border-primary/30 bg-nav/95 backdrop-blur-2xl pb-safe"
    >
      <ul className="grid grid-cols-4 px-2 py-1">
        {TABS.map(({ to, label, icon: Icon }) => {
          const active =
            to === "/"
              ? pathname === "/"
              : pathname === to ||
                pathname.startsWith(`${to}/`) ||
                (to === "/create" && pathname.startsWith("/edit/"));
          return (
            <li key={to}>
              <Link to={to} className="relative flex items-center justify-center">
                <div className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2 px-3 rounded-2xl transition-all duration-200",
                  active ? "bg-primary/15" : "hover:bg-white/5"
                )}>
                  <Icon
                    className={cn("size-5 transition-colors", active ? "text-primary" : "text-muted-foreground")}
                    strokeWidth={active ? 2.4 : 1.6}
                  />
                  <span className={cn(
                    "text-[9px] font-semibold tracking-wide transition-colors",
                    active ? "text-primary" : "text-muted-foreground/70"
                  )}>
                    {label}
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
