import { createFileRoute } from "@tanstack/react-router";
import { WorkForm } from "@/components/app/WorkForm";

export const Route = createFileRoute("/create")({
  head: () => ({
    meta: [
      { title: "작품쓰기 · DEAR NINE" },
      { name: "description", content: "나만의 로맨스 작품과 캐릭터를 직접 만들어 보세요." },
      { property: "og:title", content: "작품쓰기 · DEAR NINE" },
      { property: "og:description", content: "나만의 로맨스 작품과 캐릭터를 직접 만들어 보세요." },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CreatePage,
});

function CreatePage() {
  return (
    <main className="pb-24">
      <WorkForm title="작품쓰기" subtitle="당신만의 운명적인 사람을 그려보세요" />
    </main>
  );
}
