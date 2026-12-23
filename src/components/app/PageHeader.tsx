import type { ReactNode } from "react";
import { Heart } from "lucide-react";
import { useAuth } from "@/lib/auth";

export function PageHeader({
  title,
  subtitle,
  right,
  showHearts = true,
}: {
  title: string;
  subtitle?: string | undefined;
  right?: ReactNode;
  showHearts?: boolean;
}) {
  const { isCreator, hearts } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-nav px-5 pb-4 pt-6 backdrop-blur-xl">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {showHearts && (
            <div
              title={isCreator ? "창작자 계정 (무제한)" : `보유 하트: ${hearts}개`}
              className="flex items-center gap-1 rounded-full border border-rose-glow/30 bg-rose-glow/10 px-2.5 py-1 text-xs font-semibold text-rose-glow shrink-0 shadow-xs"
            >
              <Heart className="size-3.5 fill-rose-glow text-rose-glow" />
              <span>{isCreator ? "무제한" : `${hearts}개`}</span>
            </div>
          )}
          {right}
        </div>
      </div>
    </header>
  );
}
