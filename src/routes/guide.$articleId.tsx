import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/app-info";
import { GUIDE_ARTICLES } from "./guide";

export const Route = createFileRoute("/guide/$articleId")({
  head: ({ params }) => {
    const article = GUIDE_ARTICLES.find((a) => a.id === params.articleId);
    return {
      meta: [
        { title: article ? `${article.title} · ${APP_NAME}` : `가이드 · ${APP_NAME}` },
        {
          name: "description",
          content: article?.summary ?? "블루로즈 로맨스 가이드",
        },
        {
          property: "og:title",
          content: article ? `${article.title} · ${APP_NAME}` : `가이드 · ${APP_NAME}`,
        },
        { property: "og:description", content: article?.summary ?? "" },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "robots", content: "index, follow" },
      ],
    };
  },
  component: GuideArticlePage,
});

function GuideArticlePage() {
  const { articleId } = Route.useParams();
  const article = GUIDE_ARTICLES.find((a) => a.id === articleId);

  if (!article) {
    return (
      <main className="pb-24 flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <p className="font-display text-lg font-bold text-rose-glow">글을 찾을 수 없어요</p>
        <Button asChild variant="rose">
          <a href="/guide">가이드로 돌아가기</a>
        </Button>
      </main>
    );
  }

  return (
    <main className="pb-28">
      {/* 뒤로 가기 */}
      <div className="sticky top-0 z-10 flex items-center gap-2 bg-background/80 backdrop-blur-md px-4 py-3 border-b border-border/40">
        <Button asChild variant="ghost" size="sm">
          <a href="/guide">
            <ChevronLeft className="size-4" /> 로맨스 가이드
          </a>
        </Button>
      </div>

      <article className="px-5 pt-6 pb-8 space-y-6">
        {/* 헤더 */}
        <header className="space-y-2">
          <div className="flex items-center gap-2">
            <BookOpen className="size-3.5 text-rose-glow" />
            <span className="text-[11px] font-semibold text-rose-glow uppercase tracking-wider">
              읽기 · {article.readMin}분
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold leading-snug text-foreground">
            {article.title}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">{article.subtitle}</p>
        </header>

        {/* 요약 */}
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 px-5 py-4">
          <p className="text-sm leading-relaxed text-foreground/90">{article.summary}</p>
        </div>

        {/* 본문 */}
        <div className="space-y-5">
          {article.body.split("\n\n").map((paragraph, idx) => {
            const isHeading =
              paragraph.startsWith("로맨스") ||
              paragraph.match(/^\d\./) ||
              paragraph.endsWith("일이에요.");
            if (isHeading && paragraph.includes(":")) {
              const [heading, ...rest] = paragraph.split("\n");
              return (
                <section key={idx} className="space-y-2">
                  <h2 className="font-display text-base font-bold text-foreground leading-snug">
                    {heading}
                  </h2>
                  {rest.length > 0 && (
                    <p className="text-[15px] leading-relaxed text-foreground/85 whitespace-pre-line">
                      {rest.join("\n")}
                    </p>
                  )}
                </section>
              );
            }
            if (paragraph.startsWith("예시:")) {
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground leading-relaxed italic"
                >
                  {paragraph}
                </div>
              );
            }
            return (
              <p key={idx} className="text-[15px] leading-relaxed text-foreground/85 whitespace-pre-line">
                {paragraph}
              </p>
            );
          })}
        </div>

        {/* 다른 글 보기 */}
        <div className="border-t border-border/40 pt-6">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            다른 가이드 보기
          </p>
          <div className="space-y-2">
            {GUIDE_ARTICLES.filter((a) => a.id !== articleId).map((a) => (
              <a
                key={a.id}
                href={`/guide/${a.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card/60 px-4 py-3 text-sm font-medium text-foreground hover:border-rose-500/30 hover:bg-card transition-colors"
              >
                <span className="line-clamp-1">{a.title}</span>
                <ChevronLeft className="size-4 rotate-180 shrink-0 text-muted-foreground" />
              </a>
            ))}
          </div>
        </div>
      </article>
    </main>
  );
}
