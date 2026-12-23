import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useAppState } from "@/lib/store";
import { isAdminModeEnabled } from "@/lib/avatars";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/app/PageHeader";
import { WorkForm } from "@/components/app/WorkForm";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/edit/$workId")({
  head: () => ({
    meta: [
      { title: "작품 수정 · Blue Rose" },
      { name: "description", content: "내가 만든 로맨스 작품을 다듬어 보세요." },
      { property: "og:title", content: "작품 수정 · Blue Rose" },
      { property: "og:description", content: "내가 만든 로맨스 작품을 다듬어 보세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EditPage,
});

function EditPage() {
  const { workId } = Route.useParams();
  const { works, hydrated } = useAppState();
  const { isAdmin, user, isCreator } = useAuth();
  const isRealCreator = user?.role === "creator";
  
  const work = works.find((w) => w.id === workId);
  const isAdultWork = (work?.ageRating ?? "15") === "19";

  const back = (
    <Button asChild variant="ghost" size="sm">
      <Link to="/my">
        <ChevronLeft /> 돌아가기
      </Link>
    </Button>
  );

  if (!isAdmin) {
    return (
      <main className="pb-24">
        <PageHeader title="접근 제한" subtitle="관리자 권한 필요" right={back} />
        <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
          <p className="font-display text-lg font-bold text-rose-glow">접근 제한 안내</p>
          <p className="text-sm text-muted-foreground leading-relaxed">
            작품 수정 및 관리 기능은 관리자(창작자) 계정으로만 이용하실 수 있습니다.
          </p>
          <Button asChild variant="rose" className="mt-2">
            <Link to="/">탐색하기로 돌아가기</Link>
          </Button>
        </div>
      </main>
    );
  }

  if (work) {
    return (
      <main className="pb-24">
        <WorkForm key={work.id} initial={work} title="작품 수정" subtitle={work.title} headerRight={back} />
      </main>
    );
  }
  return (
    <main className="pb-24">
      <PageHeader title="작품 수정" subtitle={undefined} right={back} />
      {hydrated && (
        <p className="px-5 py-10 text-center text-muted-foreground">
          작품을 찾을 수 없어요.
        </p>
      )}
    </main>
  );
}
