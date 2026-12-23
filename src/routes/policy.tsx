import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";
import { PolicyContent } from "@/components/app/TermsModal";
import { APP_NAME } from "@/lib/app-info";

export const Route = createFileRoute("/policy")({
  head: () => ({
    meta: [
      { title: `운영정책 · ${APP_NAME}` },
      { name: "description", content: "BLUE ROSE의 연령 기준, 금지 콘텐츠, 신고 처리 기준을 안내합니다." },
      { name: "robots", content: "index, follow" },
    ],
  }),
  component: PolicyPage,
});

function PolicyPage() {
  return (
    <main className="pb-28">
      <PageHeader title="운영정책" subtitle="등급 기준과 신고 처리" showHearts={false} />
      <div className="px-5 py-6 text-[13px] leading-relaxed text-foreground/90 space-y-4">
        <PolicyContent />
      </div>
    </main>
  );
}
