import { useRef } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fileToAvatarDataUrl } from "@/lib/avatars";
import type { SideCharacterDraft } from "@/lib/draft";

export function SideCharacterCard({
  value,
  index,
  onChange,
  onRemove,
}: {
  value: SideCharacterDraft;
  index: number;
  onChange: (next: SideCharacterDraft) => void;
  onRemove: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  function set(field: keyof SideCharacterDraft, next: string) {
    onChange({ ...value, [field]: next });
  }

  async function upload(file?: File) {
    if (!file) return;
    try {
      const dataUrl = await fileToAvatarDataUrl(file, 480);
      set("image", dataUrl);
      toast.success("인물 사진을 담았어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "사진을 불러오지 못했어요.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const titleText = value.name.trim() ? value.name.trim() : `등장인물 ${index + 1}`;

  return (
    <div className="rounded-2xl border border-lavender/25 bg-card/80 p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-foreground">{titleText}</h3>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 text-destructive hover:text-destructive"
          onClick={onRemove}
        >
          <Trash2 className="size-4 mr-1" /> 삭제
        </Button>
      </div>

      <div className="flex items-start gap-4">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void upload(e.currentTarget.files?.[0])}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex size-24 shrink-0 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-dashed border-border bg-background/50 text-muted-foreground transition-colors hover:border-primary"
        >
          {value.image ? (
            <img src={value.image} alt={`${titleText} 사진 미리보기`} className="size-full object-cover" />
          ) : (
            <>
              <ImagePlus className="size-6" />
              <span className="text-[11px] font-medium">사진 추가</span>
            </>
          )}
        </button>
        <div className="min-w-0 flex-1 space-y-3">
          <Input
            aria-label="인물 이름"
            placeholder="이름"
            value={value.name}
            onChange={(e) => set("name", e.target.value)}
            className="h-10 text-sm"
          />
          <Select
            value={value.role || "등장인물"}
            onValueChange={(val) => set("role", val)}
          >
            <SelectTrigger aria-label="역할 선택" className="h-10 w-full text-xs">
              <SelectValue placeholder="역할 선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="주인공">주인공</SelectItem>
              <SelectItem value="서브">서브</SelectItem>
              <SelectItem value="등장인물">등장인물</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-3 pt-1">
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-muted-foreground">ai도 보는 설정</label>
          <Textarea
            aria-label="ai도 보는 설정"
            rows={3}
            placeholder="성격, 특징, 관계 설정 및 AI가 참고할 세부 배경 등"
            className="resize-none text-xs leading-relaxed"
            value={value.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 pt-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="text-xs"
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="size-3.5 mr-1" /> {value.image ? "사진 교체" : "사진 업로드"}
          </Button>
          {value.image && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-xs text-muted-foreground"
              onClick={() => set("image", "")}
            >
              사진 제거
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}