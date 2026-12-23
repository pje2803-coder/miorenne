import { ageRatingBadgeClass, ageRatingLabel } from "@/lib/age-rating";
import type { AgeRating } from "@/lib/store";

export function AgeRatingBadge({
  ageRating,
  short = false,
  className = "",
}: {
  ageRating?: AgeRating;
  short?: boolean;
  className?: string;
}) {
  // 19세 배지는 HTML에 렌더링하지 않음 (SEO 노출 방지)
  if (ageRating === "19") return null;

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-4 shadow-sm backdrop-blur ${ageRatingBadgeClass(ageRating)} ${className}`}
      aria-label={ageRatingLabel(ageRating)}
      title={ageRatingLabel(ageRating)}
    >
      {ageRatingLabel(ageRating, short)}
    </span>
  );
}
