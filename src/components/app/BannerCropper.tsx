import { useRef, useState, type PointerEvent, type WheelEvent } from "react";
import { Move, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  BANNER_HEIGHT,
  bannerImageStyle,
  DEFAULT_BANNER_CROP,
  MAX_ZOOM,
  MIN_ZOOM,
  panCrop,
  setZoom,
  type BannerCrop,
} from "@/lib/banner";
import { cn } from "@/lib/utils";

/**
 * Drag to move, pinch / wheel / slider to zoom — a live preview of the detail-popup banner.
 * Only the framing is saved; the original image stays untouched for cards and chat avatars.
 */
export function BannerCropper({
  src,
  value,
  onChange,
}: {
  src: string;
  value: BannerCrop;
  onChange: (c: BannerCrop) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);
  const crop = useRef(value);
  crop.current = value;
  const [dragging, setDragging] = useState(false);

  const sizes = () => {
    const box = boxRef.current?.getBoundingClientRect();
    const img = imgRef.current;
    return {
      box: { w: box?.width ?? 0, h: box?.height ?? 0 },
      natural: { w: img?.naturalWidth ?? 0, h: img?.naturalHeight ?? 0 },
    };
  };
  const distance = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  function onDown(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) pinch.current = { dist: distance(), zoom: crop.current.zoom };
    setDragging(true);
  }
  function onMove(e: PointerEvent<HTMLDivElement>) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size >= 2 && pinch.current) {
      const d = distance();
      if (pinch.current.dist > 0) onChange(setZoom(crop.current, (pinch.current.zoom * d) / pinch.current.dist));
      return;
    }
    const { box, natural } = sizes();
    onChange(panCrop(crop.current, e.clientX - prev.x, e.clientY - prev.y, box, natural));
  }
  function onUp(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) setDragging(false);
  }
  function onWheel(e: WheelEvent<HTMLDivElement>) {
    if (!e.deltaY) return;
    onChange(setZoom(crop.current, crop.current.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)));
  }

  const isDefault =
    value.x === DEFAULT_BANNER_CROP.x &&
    value.y === DEFAULT_BANNER_CROP.y &&
    value.zoom === DEFAULT_BANNER_CROP.zoom;

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <Label className="text-sm">상세 화면 배너 위치 조정</Label>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs text-muted-foreground"
          disabled={isDefault}
          onClick={() => onChange(DEFAULT_BANNER_CROP)}
        >
          <RotateCcw /> 처음 위치로
        </Button>
      </div>
      <div
        ref={boxRef}
        role="img"
        aria-label="배너 미리보기 — 드래그해서 위치를 옮기세요"
        style={{ height: BANNER_HEIGHT }}
        className={cn(
          "relative touch-none select-none overflow-hidden rounded-2xl bg-card ring-1 ring-border",
          dragging ? "cursor-grabbing ring-2 ring-primary" : "cursor-grab",
        )}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onWheel={onWheel}
      >
        <img
          ref={imgRef}
          src={src}
          alt=""
          draggable={false}
          className="pointer-events-none size-full"
          style={bannerImageStyle(value)}
        />
        {/* Rule-of-thirds guide while dragging */}
        <div
          className={cn(
            "pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 transition-opacity",
            dragging ? "opacity-100" : "opacity-0",
          )}
        >
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className="border border-foreground/15" />
          ))}
        </div>
        {!dragging && (
          <span className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-background/70 px-2.5 py-1 text-[11px] text-foreground/90 backdrop-blur">
            <Move className="size-3" /> 드래그해서 얼굴 위치 맞추기
          </span>
        )}
      </div>
      <div className="flex items-center gap-3 px-1">
        <ZoomOut className="size-4 shrink-0 text-muted-foreground" />
        <Slider
          aria-label="확대/축소"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.01}
          value={[value.zoom]}
          onValueChange={([z]) => onChange(setZoom(crop.current, z))}
        />
        <ZoomIn className="size-4 shrink-0 text-muted-foreground" />
      </div>
      <p className="text-center text-[11px] text-muted-foreground">
        두 손가락으로 벌려도 확대돼요 · 카드 이미지는 원본 그대로예요
      </p>
    </section>
  );
}
