/**
 * AdSlotContainer
 * - slotType="reward" : Capacitor AdMob 보상형 광고를 직접 호출합니다.
 * - slotType="infeed" : 인피드 플레이스홀더 (AdSense/AdFit 태그 삽입 예정).
 */
import { useEffect, useRef } from "react";
import { showRewardedAd } from "@/lib/admob-helper";

interface AdSlotContainerProps {
  slotType: "infeed" | "reward";
  className?: string;
  /** reward 전용: 광고 시청 완료 시 호출 */
  onRewardEarned?: () => void;
  /** reward 전용: 광고 실패/스킵 시 호출 */
  onAdFailed?: () => void;
  /** reward 전용: true면 마운트 즉시 광고 실행 */
  autoShow?: boolean;
}

export function AdSlotContainer({
  slotType,
  className,
  onRewardEarned,
  onAdFailed,
  autoShow = false,
}: AdSlotContainerProps) {
  const calledRef = useRef(false);

  useEffect(() => {
    if (slotType !== "reward" || !autoShow || calledRef.current) return;
    calledRef.current = true;
    showRewardedAd(
      () => onRewardEarned?.(),
      () => onAdFailed?.(),
    );
  }, [slotType, autoShow, onRewardEarned, onAdFailed]);

  if (slotType === "infeed") {
    return (
      <div
        className={`col-span-2 flex h-16 items-center justify-center rounded-xl border border-dashed border-border/60 bg-muted/20 text-[11px] font-medium text-muted-foreground/50 tracking-widest select-none ${className ?? ""}`}
        aria-label="광고 영역"
      >
        AD · 광고 영역
        {/* TODO: 애드센스/애드핏 인피드 태그 삽입 */}
      </div>
    );
  }

  // reward — 광고는 네이티브 오버레이로 뜨므로 UI는 로딩 표시
  return (
    <div
      className={`flex h-40 w-full items-center justify-center rounded-2xl border border-dashed border-border/60 bg-muted/20 text-[11px] font-medium text-muted-foreground/50 tracking-widest select-none ${className ?? ""}`}
      aria-label="광고 로딩 중"
    >
      광고 로딩 중…
    </div>
  );
}
