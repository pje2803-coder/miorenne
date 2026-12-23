import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { GUIDE_ARTICLES } from "./guide";

export const Route = createFileRoute("/guide/")({
  component: GuideListPage,
});

function GuideListPage() {
  return (
    <main className="pb-28">
      <PageHeader
        title="로맨스 가이드"
        subtitle="더 깊고 설레게 즐기는 방법"
      />
      <section className="space-y-4 px-5 py-6">
        {GUIDE_ARTICLES.map((article) => (
          <a
            key={article.id}
            href={`/guide/${article.id}`}
            className="block rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-rose-500/40 hover:bg-card/80 active:scale-[0.99]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-2">
                  <BookOpen className="size-3.5 shrink-0 text-rose-glow" />
                  <span className="text-[11px] font-semibold text-rose-glow uppercase tracking-wider">
                    읽기 · {article.readMin}분
                  </span>
                </div>
                <h2 className="font-display text-base font-bold leading-snug text-foreground">
                  {article.title}
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {article.subtitle}
                </p>
                <p className="text-sm text-foreground/80 leading-relaxed line-clamp-2">
                  {article.summary}
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground mt-1" />
            </div>
          </a>
        ))}
      </section>
    </main>
  );
}
