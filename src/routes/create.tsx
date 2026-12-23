import { createFileRoute } from "@tanstack/react-router";
import { WorkForm } from "@/components/app/WorkForm";

export const Route = createFileRoute("/create")({
  head: () => ({
    meta: [
      { title: "창작하기 · Blue Rose" },
      { name: "description", content: "나만의 로맨스 작품과 캐릭터를 직접 만들어 보세요." },
      { property: "og:title", content: "창작하기 · Blue Rose" },
      { property: "og:description", content: "나만의 로맨스 작품과 캐릭터를 직접 만들어 보세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CreatePage,
});

function CreatePage() {
  return (
    <main className="pb-24">
      <WorkForm title="창작하기" subtitle="당신만의 운명적인 사람을 그려보세요" />
    </main>
  );
}
