import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";
import { PrivacyContent } from "@/components/app/TermsModal";
import { APP_NAME } from "@/lib/app-info";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: `개인정보처리방침 · ${APP_NAME}` },
      {
        name: "description",
        content:
          "BLUE ROSE는 사용자 정보를 외부 서버에 저장하지 않습니다. 저장 위치, 광고 쿠키, 삭제 방법을 안내합니다.",
      },
      { name: "robots", content: "index, follow" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <main className="pb-28">
      <PageHeader title="개인정보처리방침" subtitle="데이터 저장과 광고 쿠키 안내" showHearts={false} />
      <div className="px-5 py-6 text-[13px] leading-relaxed text-foreground/90 space-y-4">
        <PrivacyContent />
      </div>
    </main>
  );
}
