import { useState } from "react";
import { Check, Copy, Database, Download, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { actions, useAppState, type Work } from "@/lib/store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface SeedDataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SeedDataDialog({ open, onOpenChange }: SeedDataDialogProps) {
  const { works } = useAppState();
  const [copied, setCopied] = useState(false);
  const [inputJson, setInputJson] = useState("");
  const [mode, setMode] = useState<"export" | "import">("export");

  // Get current non-persona works
  const currentWorks = works.filter((w) => !w.id.startsWith("persona-"));
  const worksJson = JSON.stringify(currentWorks, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(worksJson);
      setCopied(true);
      toast.success(`${currentWorks.length}개 작품 데이터가 클립보드에 복사되었어요!`);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("클립보드 복사에 실패했습니다. 아래 텍스트박스에서 직접 복사해 주세요.");
    }
  };

  const handleDownload = () => {
    const blob = new Blob([worksJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `seed-works-${currentWorks.length}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("seed-works.json 파일을 다운로드했어요.");
  };

  const handleImport = () => {
    if (!inputJson.trim()) {
      toast.error("적용할 JSON 데이터를 입력해 주세요.");
      return;
    }
    try {
      const parsed = JSON.parse(inputJson);
      if (!Array.isArray(parsed)) {
        toast.error("작품 목록 배열 형태([{...}, {...}])의 JSON이어야 합니다.");
        return;
      }
      const count = actions.applySeedWorks(parsed);
      if (count > 0) {
        toast.success(`${count}개의 작품 시드 데이터를 이 기기에 즉시 적용했어요!`);
        setInputJson("");
        onOpenChange(false);
      } else {
        toast.error("가져올 수 있는 유효한 작품 데이터가 없어요.");
      }
    } catch (e) {
      toast.error("올바른 JSON 형식이 아닙니다.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-rose-glow mb-1">
            <Database className="size-5 text-rose-500" />
            <DialogTitle className="text-lg font-bold">중앙 시드 데이터 동기화 관리</DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            어떤 기기나 브라우저에서 접속하든 동일한 {currentWorks.length}개 작품이 영구적으로 노출되도록
            중앙 시드 데이터를 추출하거나 다른 기기에 즉시 적용할 수 있습니다.
          </DialogDescription>
        </DialogHeader>

        <div className="flex rounded-lg bg-secondary/50 p-1 my-2">
          <button
            type="button"
            onClick={() => setMode("export")}
            className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-all ${
              mode === "export"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            내 브라우저 작품 ({currentWorks.length}개) 추출하기
          </button>
          <button
            type="button"
            onClick={() => setMode("import")}
            className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-all ${
              mode === "import"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            시드 데이터 직접 적용(붙여넣기)
          </button>
        </div>

        {mode === "export" ? (
          <div className="space-y-3.5">
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3.5 text-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold text-rose-200">
                <Sparkles className="size-4 text-rose-400" />
                <span>모든 기기 고정 방법 안내</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                아래 <span className="text-foreground font-medium">[시드 데이터 복사]</span> 버튼을 누른 뒤,
                <strong> AI 에이전트 채팅창에 그대로 붙여넣어 주시면</strong> 코드(
                <code className="text-rose-300">src/lib/seed-works.ts</code>)에 영구 고정되어
                모든 사용자 및 모든 기기에서 24개 작품이 중앙 DB처럼 영구히 조회됩니다.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-foreground">
                  추출된 작품 데이터 ({currentWorks.length}개)
                </span>
                <span className="text-[11px] text-muted-foreground">JSON 형식</span>
              </div>
              <Textarea
                readOnly
                value={worksJson}
                className="h-44 font-mono text-[11px] leading-tight resize-none bg-card/60"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownload}
                className="text-xs border-border"
              >
                <Download className="size-3.5 mr-1" />
                파일 다운로드 (.json)
              </Button>
              <Button
                variant="rose"
                size="sm"
                onClick={handleCopy}
                className="text-xs font-semibold shadow-sm"
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 mr-1" /> 복사 완료!
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5 mr-1" /> 시드 데이터 전체 복사
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="rounded-xl border border-border bg-card/60 p-3.5 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-foreground">
                <Upload className="size-4 text-primary" />
                <span>다른 기기나 백업에서 복원하기</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                복사해 둔 시드 JSON 데이터를 아래에 붙여넣고 [시드 데이터 적용하기]를 누르면,
                이 브라우저에도 즉시 전체 작품이 복원됩니다.
              </p>
            </div>

            <Textarea
              placeholder="[{ ... 작품 JSON 데이터 ... }]"
              value={inputJson}
              onChange={(e) => setInputJson(e.target.value)}
              className="h-44 font-mono text-[11px] leading-tight resize-none bg-card/60"
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                variant="rose"
                size="sm"
                onClick={handleImport}
                className="text-xs font-semibold"
              >
                <Database className="size-3.5 mr-1" />
                시드 데이터 적용하기
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
