import { useRef, useState } from "react";
import { ImagePlus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fileToAvatarDataUrl } from "@/lib/avatars";

export function BasicImageUpload({
  value,
  onUpload,
  onSave,
}: {
  value: string;
  onUpload: (dataUrl: string) => void;
  onSave?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await fileToAvatarDataUrl(file, 800);
      onUpload(dataUrl);
      toast.success("기본 이미지를 적용했어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "이미지를 불러오지 못했어요.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function handleRemove() {
    onUpload("");
    if (onSave) {
      // 편집 모드: 삭제 즉시 저장
      onSave();
    }
    toast.success("기본 이미지를 삭제했어요.");
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border/70 bg-background/40 p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">작품 기본 이미지</span>
        <span className="text-[10px] text-muted-foreground">선택 사항</span>
      </div>

      {/* 클릭 가능한 미리보기 영역 */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => void upload(event.currentTarget.files?.[0])}
      />

      <button
        type="button"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        className="group relative w-full overflow-hidden rounded-xl border-2 border-dashed border-border/60 bg-muted/30 transition-colors hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
        style={{ aspectRatio: "16/7", minHeight: 100 }}
        aria-label={value ? "기본 이미지 변경" : "기본 이미지 업로드"}
      >
        {value ? (
          <>
            <img
              src={value}
              alt="작품 기본 이미지 미리보기"
              className="absolute inset-0 size-full object-cover"
            />
            {/* 호버 오버레이 */}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <Pencil className="size-6 text-white" />
              <span className="text-xs font-semibold text-white">이미지 변경</span>
            </div>
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImagePlus className="size-8 opacity-50" />
            <span className="text-xs">클릭해서 이미지 업로드</span>
            <span className="text-[10px] opacity-60">JPG · PNG · 15MB 이하</span>
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70">
            <span className="text-xs text-muted-foreground">처리 중…</span>
          </div>
        )}
      </button>

      {/* 버튼 행 */}
      {value && (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="flex-1"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            <Pencil className="size-3.5" /> 이미지 변경
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={handleRemove}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      )}

      {/* 편집 모드: 즉시 저장 버튼 */}
      {onSave && value && (
        <Button
          type="button"
          size="sm"
          variant="rose"
          className="w-full"
          onClick={onSave}
        >
          기본 이미지 저장
        </Button>
      )}

      {/* 신규 창작: 안내 문구 */}
      {!onSave && (
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          이미지를 선택하면 작품 등록 시 함께 저장됩니다.
          {value && " ✓ 이미지가 선택됐어요."}
        </p>
      )}
    </div>
  );
}
