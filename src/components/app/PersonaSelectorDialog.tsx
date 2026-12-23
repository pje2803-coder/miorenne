import { useRef, useState } from "react";
import { Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { actions, newId, type UserPersona, type Work } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PersonaImageInput } from "@/components/app/PersonaImageInput";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function PersonaSelectorDialog({
  open,
  work,
  userPersonas,
  selectedPersonaId,
  onOpenChange,
  onSelect,
}: {
  open: boolean;
  work: Work;
  userPersonas: UserPersona[];
  selectedPersonaId: string | null;
  onOpenChange: (open: boolean) => void;
  onSelect: (personaId: string | null) => void;
}) {
  const [editing, setEditing] = useState<UserPersona | null>(null);
  const [newPersonaDialogOpen, setNewPersonaDialogOpen] = useState(false);
  const [editPersonaDialogOpen, setEditPersonaDialogOpen] = useState(false);
  const suppressCloseRedirect = useRef(false);
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [appearance, setAppearance] = useState("");
  const [personality, setPersonality] = useState("");
  const [creatorCustomNames, setCreatorCustomNames] = useState<Record<string, string>>({});

  function resetForm() {
    setEditing(null);
    setName("");
    setImage("");
    setAppearance("");
    setPersonality("");
  }

  function beginCreate() {
    suppressCloseRedirect.current = true;
    resetForm();
    onOpenChange(false);
    setNewPersonaDialogOpen(true);
  }

  function beginEdit(persona: UserPersona) {
    suppressCloseRedirect.current = true;
    setEditing(persona);
    setName(persona.name);
    setImage(persona.image ?? "");
    setAppearance(persona.appearance);
    setPersonality(persona.personality);
    onOpenChange(false);
    setEditPersonaDialogOpen(true);
  }

  function beginEditCreatorPersona(idx: number) {
    const creatorPersona = work.creatorPersonas?.[idx];
    if (!creatorPersona) return;
    suppressCloseRedirect.current = true;
    setEditing(null);
    const customName = creatorCustomNames[`creator:${idx + 1}`];
    setName(customName || creatorPersona.name || `창작자 페르소나 ${idx + 1}`);
    setImage(creatorPersona.image ?? "");
    setAppearance(creatorPersona.appearance ?? "");
    setPersonality(creatorPersona.personality ?? "");
    onOpenChange(false);
    setEditPersonaDialogOpen(true);
  }

  function save() {
    if (!name.trim()) return;
    const persona: UserPersona = {
      id: editing?.id ?? newId("persona"),
      name: name.trim(),
      ...(image ? { image } : {}),
      appearance: appearance.trim(),
      personality: personality.trim(),
      createdAt: editing?.createdAt ?? Date.now(),
    };
    try {
      actions.saveUserPersona(persona);
      toast.success(editing ? "페르소나를 수정했어요." : "새 페르소나를 만들었어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "페르소나를 저장하지 못했어요.");
      return;
    }
    onSelect(`user:${persona.id}`);
    resetForm();
    setNewPersonaDialogOpen(false);
    setEditPersonaDialogOpen(false);
    onOpenChange(false);
  }

  function remove(persona: UserPersona) {
    try {
      actions.deleteUserPersona(persona.id);
      toast.success(`'${persona.name}' 페르소나를 삭제했어요.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "페르소나를 삭제하지 못했어요.");
      return;
    }
    if (selectedPersonaId === `user:${persona.id}`) onSelect(null);
    if (editing?.id === persona.id) resetForm();
  }

  type PersonaItem = {
    id: string;
    type: "creator" | "user";
    name: string;
    image?: string | undefined;
    appearance?: string | undefined;
    personality?: string | undefined;
    creatorIndex?: number;
    rawUserPersona?: UserPersona;
  };

  const allPersonas: PersonaItem[] = [];

  [0, 1].forEach((index) => {
    const p = work.creatorPersonas?.[index];
    const available = Boolean(
      p && Object.values(p).some((v) => typeof v === "string" && v.trim()),
    );
    if (!available) return;
    const id = `creator:${index + 1}`;
    const customName = creatorCustomNames[id];
    const displayName = customName || p?.name?.trim() || `창작자 페르소나 ${index + 1}`;
    allPersonas.push({
      id,
      type: "creator",
      name: displayName,
      image: p?.image,
      appearance: p?.appearance,
      personality: p?.personality,
      creatorIndex: index,
    });
  });

  userPersonas.forEach((p) => {
    allPersonas.push({
      id: `user:${p.id}`,
      type: "user",
      name: p.name,
      image: p.image,
      appearance: p.appearance,
      personality: p.personality,
      rawUserPersona: p,
    });
  });

  const currentPersona = selectedPersonaId
    ? allPersonas.find((p) => p.id === selectedPersonaId) ?? null
    : null;

  function applyPersonaChoice(targetId: string | null) {
    if (targetId?.startsWith("creator:")) {
      const idx = parseInt(targetId.slice(8), 10) - 1;
      const creatorPersona = work.creatorPersonas?.[idx];
      const customName = creatorCustomNames[targetId]?.trim();
      if (creatorPersona && customName && customName !== creatorPersona.name?.trim()) {
        const persona: UserPersona = {
          id: newId("persona"),
          name: customName,
          ...(creatorPersona.image ? { image: creatorPersona.image } : {}),
          appearance: creatorPersona.appearance?.trim() ?? "",
          personality: creatorPersona.personality?.trim() ?? "",
          createdAt: Date.now(),
        };
        try {
          actions.saveUserPersona(persona);
          onSelect(`user:${persona.id}`);
          toast.success(`'${persona.name}' 페르소나를 적용했어요.`);
          resetForm();
          onOpenChange(false);
          return;
        } catch {
          // fallback
        }
      }
    }
    onSelect(targetId);
    if (targetId) {
      const p = allPersonas.find((item) => item.id === targetId);
      if (p) toast.success(`'${p.name}' 페르소나를 적용했어요.`);
    } else {
      toast.success("페르소나 없이 기본 '나'로 변경했어요.");
    }
    resetForm();
    onOpenChange(false);
  }

  const allUserValuesFilled = name.trim().length > 0;

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            if (suppressCloseRedirect.current) {
              suppressCloseRedirect.current = false;
              return;
            }
            resetForm();
          }
          onOpenChange(next);
        }}
      >
        <DialogContent className="max-h-[85dvh] w-[min(92vw,400px)] overflow-y-auto overflow-x-hidden border-lavender/20 bg-popover p-0">
          <div className="p-5 sm:p-6 space-y-5">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-display text-xl">
                <UserRound className="size-5 text-lavender" /> 주인공 페르소나
              </DialogTitle>
              <DialogDescription className="leading-relaxed text-xs">
                이번 이야기에서 당신의 모습을 골라 주세요. 현재 사용 중인 페르소나와 기타 페르소나 목록을 확인하고 변경할 수 있어요.
              </DialogDescription>
            </DialogHeader>

            {/* 현재 사용 중 요약 (한 줄) */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card/60 px-3 py-2">
              <p className="min-w-0 truncate text-xs text-muted-foreground">
                현재 사용 중:{" "}
                <span className="font-semibold text-foreground">
                  {currentPersona ? currentPersona.name : "기본 '나'"}
                </span>
              </p>
              {currentPersona && (
                <button
                  type="button"
                  onClick={() => applyPersonaChoice(null)}
                  className="shrink-0 text-[11px] text-muted-foreground underline-offset-4 hover:underline hover:text-foreground"
                >
                  기본 '나'로
                </button>
              )}
            </div>

            {/* 새 페르소나 만들기 */}
            <Button
              type="button"
              size="sm"
              variant="soft"
              className="h-8 w-full text-xs text-primary font-medium"
              onClick={beginCreate}
            >
              <Plus className="size-3.5 mr-1" /> 새 페르소나 만들기
            </Button>

            {/* 정사각형 페르소나 카드 그리드 */}
            <div className="grid grid-cols-3 gap-2.5">
              {allPersonas.map((p) => {
                const isCurrent = p.id === selectedPersonaId;
                return (
                  <div
                    key={p.id}
                    className={cn(
                      "flex aspect-square flex-col overflow-hidden rounded-xl border bg-card/70",
                      isCurrent
                        ? "border-primary ring-2 ring-primary/50"
                        : "border-border hover:border-lavender/40",
                    )}
                  >
                    {/* 이미지 (누르면 선택) */}
                    <button
                      type="button"
                      aria-label={`${p.name} 선택`}
                      className="relative min-h-0 flex-1 overflow-hidden"
                      onClick={() => applyPersonaChoice(p.id)}
                    >
                      <PersonaAvatar
                        image={p.image}
                        name={p.name}
                        className="size-full rounded-none border-0 bg-accent/40"
                      />
                      {isCurrent && (
                        <span className="absolute right-1 top-1 rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-semibold text-primary-foreground shadow-sm">
                          사용 중
                        </span>
                      )}
                    </button>

                    <p className="shrink-0 truncate px-1.5 pt-1 text-center text-[11px] font-semibold text-foreground" title={p.name}>
                      {p.name}
                    </p>

                    {/* 수정 / 선택 / 삭제 */}
                    <div className="flex shrink-0 items-center justify-center gap-1 p-1.5">
                      {p.type === "creator" ? (
                        <button
                          type="button"
                          title="이름 설정"
                          aria-label="이름 설정"
                          onClick={() => beginEditCreatorPersona(p.creatorIndex!)}
                          className="flex size-6 items-center justify-center rounded-md border border-lavender/30 bg-lavender/10 text-lavender hover:bg-lavender/20"
                        >
                          <Pencil className="size-3" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          title="수정"
                          aria-label="수정"
                          onClick={() => beginEdit(p.rawUserPersona!)}
                          className="flex size-6 items-center justify-center rounded-md border border-lavender/30 bg-lavender/10 text-lavender hover:bg-lavender/20"
                        >
                          <Pencil className="size-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => applyPersonaChoice(p.id)}
                        className="h-6 rounded-md bg-primary/90 px-2.5 text-[10px] font-bold text-primary-foreground hover:bg-primary"
                      >
                        선택
                      </button>
                      {p.type === "user" && (
                        <button
                          type="button"
                          title="삭제"
                          aria-label="삭제"
                          onClick={() => remove(p.rawUserPersona!)}
                          className="flex size-6 items-center justify-center rounded-md border border-border/60 text-muted-foreground hover:border-destructive/50 hover:text-destructive"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* 새 페르소나 타일 */}
              <button
                type="button"
                onClick={beginCreate}
                className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-lavender/40 text-lavender/80 transition-colors hover:border-primary/60 hover:text-primary"
              >
                <span className="flex size-9 items-center justify-center rounded-full border border-lavender/30 bg-accent/30">
                  <Plus className="size-5" />
                </span>
                <span className="text-[10px] font-medium">새 페르소나</span>
              </button>
            </div>

          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={newPersonaDialogOpen}
        onOpenChange={(next) => {
          setNewPersonaDialogOpen(next);
          if (!next) {
            resetForm();
            onOpenChange(true);
          }
        }}
      >
        <DialogContent className="max-h-[85dvh] w-[min(92vw,400px)] overflow-y-auto overflow-x-hidden border-lavender/20 bg-popover p-0">
          <div className="p-5 sm:p-6">
            <DialogHeader>
              <DialogTitle className="font-display text-xl">새 페르소나 만들기</DialogTitle>
              <DialogDescription className="leading-relaxed">
                직접 만든 페르소나를 적용하면 바로 이 채팅에 사용할 수 있어요.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-5 space-y-3 rounded-2xl border border-primary/25 bg-card/60 p-4">
              <PersonaImageInput value={image} onChange={setImage} />
              <label className="block space-y-1.5 text-xs text-muted-foreground">
                이름 <span className="text-lavender">(필수)</span>
                <Input autoFocus maxLength={40} value={name} onChange={(event) => setName(event.target.value)} placeholder="이름을 입력하세요" />
              </label>
              <label className="block space-y-1.5 text-xs text-muted-foreground">
                외모 및 특징
                <Textarea maxLength={1200} rows={3} value={appearance} onChange={(event) => setAppearance(event.target.value)} placeholder="머리 모양, 눈빛, 분위기처럼 첫눈에 사람답게 떠하고 싶은 모습을 적어 주세요." />
              </label>
              <label className="block space-y-1.5 text-xs text-muted-foreground">
                성격 · 배경 설정 <span className="font-semibold text-blue-500">(나이, 성별, 직업, 주인공과의 관계 꼭 쓰기)</span>
                <Textarea
                  maxLength={1800}
                  rows={5}
                  value={personality}
                  onChange={(event) => setPersonality(event.target.value)}
                  placeholder={"[필수 쓰기 항목]\n- 나이:\n- 성별:\n- 직업:\n- 주인공과의 관계\n\n예) 24세, 여성, 프리랜서. 주인공과는 오랜 소꿉친구이자 첫사랑"}
                />
              </label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    resetForm();
                    setNewPersonaDialogOpen(false);
                    onOpenChange(true);
                  }}
                >
                  취소
                </Button>
                <Button type="button" variant="default" className="flex-1" disabled={!allUserValuesFilled} onClick={save}>
                  저장하기
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editPersonaDialogOpen}
        onOpenChange={(next) => {
          setEditPersonaDialogOpen(next);
          if (!next) {
            resetForm();
            onOpenChange(true);
          }
        }}
      >
        <DialogContent className="max-h-[85dvh] w-[min(92vw,400px)] overflow-y-auto overflow-x-hidden border-lavender/20 bg-popover p-0">
          <div className="p-5 sm:p-6">
            <DialogHeader>
              <DialogTitle className="font-display text-xl">
                {editing ? "페르소나 수정" : "페르소나 확인 및 이름 설정"}
              </DialogTitle>
              <DialogDescription className="leading-relaxed">
                {editing
                  ? "페르소나의 이름, 외모, 성격 설정을 수정할 수 있어요."
                  : "창작자가 만든 페르소나 설정이에요. 사용하기 전 이름만 설정하면 그대로 적용할 수 있어요."}
              </DialogDescription>
            </DialogHeader>

            <div className="mt-5 space-y-3 rounded-2xl border border-primary/25 bg-card/60 p-4">
              <PersonaImageInput value={image} onChange={setImage} />
              <label className="block space-y-1.5 text-xs text-muted-foreground">
                이름 <span className="text-lavender">(필수)</span>
                <Input autoFocus maxLength={40} value={name} onChange={(event) => setName(event.target.value)} placeholder="이름을 입력하세요" />
              </label>
              <label className="block space-y-1.5 text-xs text-muted-foreground">
                외모 및 특징
                <Textarea maxLength={1200} rows={3} value={appearance} onChange={(event) => setAppearance(event.target.value)} placeholder="머리 모양, 눈빛, 분위기처럼 첫눈에 사람답게 떠하고 싶은 모습을 적어 주세요." />
              </label>
              <label className="block space-y-1.5 text-xs text-muted-foreground">
                성격 · 배경 설정 <span className="font-semibold text-blue-500">(나이, 성별, 직업, 주인공과의 관계 꼭 쓰기)</span>
                <Textarea
                  maxLength={1800}
                  rows={5}
                  value={personality}
                  onChange={(event) => setPersonality(event.target.value)}
                  placeholder={"[필수 쓰기 항목]\n- 나이:\n- 성별:\n- 직업:\n- 주인공과의 관계\n\n예) 24세, 여성, 프리랜서. 주인공과는 오랜 소꿉친구이자 첫사랑"}
                />
              </label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    resetForm();
                    setEditPersonaDialogOpen(false);
                    onOpenChange(true);
                  }}
                >
                  취소
                </Button>
                <Button type="button" variant="default" className="flex-1" disabled={!allUserValuesFilled} onClick={save}>
                  {editing ? "수정 완료하고 적용" : "저장하기 및 새 페르소나 적용"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PersonaAvatar({ image, name, className = "size-12 rounded-xl" }: { image?: string | undefined; name: string; className?: string }) {
  return (
    <span className={cn("flex shrink-0 items-center justify-center overflow-hidden border border-lavender/30 bg-accent/30 text-lavender/70 shadow-2xs", className)}>
      {image ? <img src={image} alt={`${name} 초상`} className="size-full object-cover" /> : <UserRound className="size-6" />}
    </span>
  );
}
