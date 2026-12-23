import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";
import { TermsContent } from "@/components/app/TermsModal";
import { APP_NAME } from "@/lib/app-info";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: `이용약관 · ${APP_NAME}` },
      { name: "description", content: "BLUE ROSE AI 로맨스 채팅 서비스의 이용약관입니다." },
      { name: "robots", content: "index, follow" },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <main className="pb-28">
      <PageHeader title="이용약관" subtitle="서비스 이용 조건과 규칙" showHearts={false} />
      <div className="px-5 py-6 text-[13px] leading-relaxed text-foreground/90 space-y-4">
        <TermsContent />
      </div>
    </main>
  );
}
