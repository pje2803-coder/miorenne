import { useRef, useState } from "react";
import { ImagePlus, LoaderCircle, Link2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fileToAvatarDataUrl, imageUrlToAvatarDataUrl } from "@/lib/avatars";

export function PersonaImageInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (image: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      onChange(await fileToAvatarDataUrl(file, 480));
      toast.success("페르소나 초상을 담았어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "이미지를 불러오지 못했어요.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function loadUrl() {
    if (!url.trim()) return;
    setBusy(true);
    try {
      onChange(await imageUrlToAvatarDataUrl(url.trim(), 480));
      setUrl("");
      toast.success("이미지 주소에서 초상을 담았어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "주소의 이미지를 불러오지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border/80 bg-background/50 p-4">
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
        <div className="flex size-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-lavender/35 bg-accent/30 text-muted-foreground shadow-md transition-all">
          {value ? (
            <img src={value} alt="페르소나 미리보기" className="size-full object-cover" />
          ) : (
            <div className="flex flex-col items-center gap-2 p-2 text-center text-xs text-muted-foreground">
              <ImagePlus className="size-8 text-lavender/60" />
              <span className="font-medium text-[11px]">사진 등록</span>
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2.5 w-full">
          <div className="flex flex-wrap items-center gap-2">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(event) => void upload(event.currentTarget.files?.[0])} />
            <Button type="button" size="sm" variant="outline" className="border-lavender/30 hover:border-lavender" disabled={busy} onClick={() => fileRef.current?.click()}>
              <Upload className="size-4 mr-1.5" /> 사진 파일 올리기
            </Button>
            {value && (
              <Button type="button" size="sm" variant="ghost" className="text-muted-foreground hover:text-destructive" disabled={busy} onClick={() => onChange("")}>
                <Trash2 className="size-4 mr-1.5" /> 제거
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Input
              aria-label="페르소나 이미지 URL"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && (event.preventDefault(), void loadUrl())}
              placeholder="또는 이미지 주소(URL) 입력"
              className="min-w-0 text-xs"
            />
            <Button type="button" size="icon" variant="soft" aria-label="이미지 주소 적용" title="이미지 주소 적용" disabled={busy || !url.trim()} onClick={() => void loadUrl()}>
              {busy ? <LoaderCircle className="animate-spin" /> : <Link2 />}
            </Button>
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            선택한 사진은 선명한 크기(480px)로 저장되어 채팅창과 선택 목록에 나타납니다.
          </p>
        </div>
      </div>
    </div>
  );
}
