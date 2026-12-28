import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/",       label: "탐색", icon: "/crown.png"     },
  { to: "/chats",  label: "대화", icon: "/butterfly.png" },
  { to: "/create", label: "창작", icon: "/sparkle.png"   },
  { to: "/my",     label: "마이", icon: "/ribbon.png"    },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname.startsWith("/chat/")) return null;
  if (pathname.startsWith("/work/")) return null;

  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-5xl border-t border-border/40 backdrop-blur-2xl pb-safe"
      style={{ backgroundColor: "#FEFCFD" }}
    >
      <ul className="grid grid-cols-4 px-2 py-1">
        {TABS.map(({ to, label, icon }) => {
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
                  "flex flex-col items-center justify-center gap-0.5 py-2 px-3 rounded-2xl transition-all duration-200",
                  active ? "bg-primary/15" : "hover:bg-white/5"
                )}>
                  <img
                    src={icon}
                    alt=""
                    className={cn(
                      "h-5 w-auto transition-opacity",
                      active ? "opacity-100" : "opacity-50"
                    )}
                  />
                  <span className={cn(
                    "text-[11px] font-bold tracking-wide transition-colors",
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
