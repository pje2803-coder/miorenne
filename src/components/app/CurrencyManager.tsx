/**
 * CurrencyManager — 관리자 전용 재화관리 패널.
 * 비밀번호 입력 후에만 내용이 보입니다.
 * 광고형 충전 / 출첵 광고 / 직접 충전 세 가지 소스별로 분류해 보여줍니다.
 */
import { useState, useCallback } from "react";
import { Lock, Eye, EyeOff, Heart, Gift, Sparkles, RefreshCw } from "lucide-react";
import { ADMIN_PASSWORD } from "@/lib/avatars";
import { getRegisteredUsers, type FreeHeartBatch } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type SourceStat = {
  total: number;    // 현재 보유 중인 미사용 하트 합계
  batches: (FreeHeartBatch & { username: string; nickname: string })[];
};

function buildStats(source: "attendance" | "ad") {
  const users = getRegisteredUsers();
  const stat: SourceStat = { total: 0, batches: [] };
  const now = Date.now();
  for (const u of users) {
    const fb = (u.freeHearts ?? []).filter(
      (b) => b.source === source && b.expiresAt > now && b.amount > 0,
    );
    for (const b of fb) {
      stat.total += b.amount;
      stat.batches.push({ ...b, username: u.username, nickname: u.nickname });
    }
  }
  return stat;
}

function buildPaidStats() {
  const users = getRegisteredUsers();
  let total = 0;
  const rows: { username: string; nickname: string; hearts: number }[] = [];
  for (const u of users) {
    if ((u.hearts ?? 0) > 0) {
      total += u.hearts ?? 0;
      rows.push({ username: u.username, nickname: u.nickname, hearts: u.hearts ?? 0 });
    }
  }
  return { total, rows };
}

interface CurrencyManagerProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function CurrencyManager({ open, onOpenChange }: CurrencyManagerProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [pw, setPw] = useState("");
  const [pwError, setPwError] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [tab, setTab] = useState<"ad" | "attendance" | "paid">("attendance");
  const [tick, setTick] = useState(0); // 새로고침 트리거

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  function tryUnlock() {
    if (pw === ADMIN_PASSWORD) {
      setUnlocked(true);
      setPwError("");
      setPw("");
    } else {
      setPwError("비밀번호가 올바르지 않습니다.");
    }
  }

  function handleClose() {
    setUnlocked(false);
    setPw("");
    setPwError("");
    onOpenChange(false);
  }

  // 통계는 잠금 해제 후 + 새로고침 시에만 계산
  const adStat = unlocked ? buildStats("ad") : null;
  const attendStat = unlocked ? buildStats("attendance") : null;
  const paidStat = unlocked ? buildPaidStats() : null;

  // 전체 합산
  const grandTotal = unlocked
    ? (adStat?.total ?? 0) + (attendStat?.total ?? 0) + (paidStat?.total ?? 0)
    : 0;

  // tick 사용 (lint silence)
  void tick;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="max-w-lg max-h-[85dvh] overflow-y-auto border-rose-glow/30 bg-popover">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <Heart className="size-4 fill-rose-glow text-rose-glow" />
            재화관리
            <span className="ml-auto text-[10px] font-normal rounded-full bg-rose-glow/20 border border-rose-glow/40 px-2 py-0.5 text-rose-glow">
              관리자 전용
            </span>
          </DialogTitle>
        </DialogHeader>

        {!unlocked ? (
          /* ── 잠금 화면 ── */
          <div className="space-y-4 py-2">
            <div className="flex flex-col items-center gap-2 py-4 text-muted-foreground">
              <Lock className="size-8 text-rose-glow" />
              <p className="text-sm font-semibold text-foreground">관리자 비밀번호를 입력하세요</p>
              <p className="text-xs text-muted-foreground">재화 현황은 관리자 외에 노출되지 않습니다.</p>
            </div>
            <div className="relative">
              <Input
                type={showPw ? "text" : "password"}
                value={pw}
                onChange={(e) => { setPw(e.target.value); setPwError(""); }}
                onKeyDown={(e) => e.key === "Enter" && tryUnlock()}
                placeholder="비밀번호"
                className="pr-10"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
              >
                {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {pwError && <p className="text-xs text-destructive">{pwError}</p>}
            <Button variant="default" className="w-full" onClick={tryUnlock}>
              확인
            </Button>
          </div>
        ) : (
          /* ── 재화 현황 ── */
          <div className="space-y-4">
            {/* 전체 요약 */}
            <div className="rounded-xl border border-rose-glow/30 bg-rose-glow/5 px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">전체 보유 하트 합계</p>
                <p className="text-2xl font-bold text-rose-glow tabular-nums">
                  <Heart className="inline size-4 fill-rose-glow text-rose-glow mr-1 mb-0.5" />
                  {grandTotal.toLocaleString()}개
                </p>
              </div>
              <button
                type="button"
                title="새로고침"
                onClick={refresh}
                className="rounded-full border border-border p-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <RefreshCw className="size-4" />
              </button>
            </div>

            {/* 탭 */}
            <div className="flex gap-1 rounded-xl border border-border bg-muted/30 p-1">
              {(
                [
                  { key: "attendance", label: "출첵 광고", icon: <Sparkles className="size-3" />, count: attendStat?.total ?? 0 },
                  { key: "ad", label: "광고형 충전", icon: <Gift className="size-3" />, count: adStat?.total ?? 0 },
                  { key: "paid", label: "직접 충전", icon: <Heart className="size-3 fill-rose-glow text-rose-glow" />, count: paidStat?.total ?? 0 },
                ] as const
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    tab === t.key
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.icon}
                  {t.label}
                  <span className={`ml-0.5 tabular-nums ${tab === t.key ? "text-rose-glow" : "opacity-60"}`}>
                    ({t.count})
                  </span>
                </button>
              ))}
            </div>

            {/* 탭 내용 */}
            {tab === "attendance" && attendStat && (
              <StatTable
                label="출첵 광고 충전"
                description="출석체크 광고 시청으로 받은 무료 하트 (10일 유효)"
                stat={attendStat}
                accent="sky"
              />
            )}
            {tab === "ad" && adStat && (
              <StatTable
                label="광고형 충전"
                description="일반 광고 시청으로 받은 무료 하트 (10일 유효)"
                stat={adStat}
                accent="sky"
              />
            )}
            {tab === "paid" && paidStat && (
              <PaidTable stat={paidStat} />
            )}

            <Button variant="outline" className="w-full" onClick={handleClose}>닫기</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function StatTable({
  label,
  description,
  stat,
  accent,
}: {
  label: string;
  description: string;
  stat: SourceStat;
  accent: "rose" | "sky";
}) {
  const color = accent === "rose" ? "text-rose-glow" : "text-sky-300";
  return (
    <div className="space-y-3">
      <div>
        <p className={`text-sm font-semibold ${color}`}>{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
        <p className={`mt-1 text-lg font-bold tabular-nums ${color}`}>
          현재 보유 합계: {stat.total.toLocaleString()}개
        </p>
      </div>
      {stat.batches.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">보유 중인 하트 없음</p>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden text-xs">
          <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-0 bg-muted/40 px-3 py-2 font-semibold text-muted-foreground">
            <span>닉네임</span>
            <span>아이디</span>
            <span className="text-right">하트</span>
            <span className="text-right pl-4">만료일</span>
          </div>
          <div className="divide-y divide-border/50 max-h-56 overflow-y-auto">
            {stat.batches
              .sort((a, b) => a.expiresAt - b.expiresAt)
              .map((b, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_auto_auto] gap-0 px-3 py-2 hover:bg-muted/20">
                  <span className="truncate">{b.nickname}</span>
                  <span className="truncate text-muted-foreground">{b.username}</span>
                  <span className={`text-right font-semibold tabular-nums ${color}`}>{b.amount}</span>
                  <span className="text-right pl-4 text-muted-foreground tabular-nums">
                    {new Date(b.expiresAt).toLocaleDateString("ko-KR", { month: "2-digit", day: "2-digit" })}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PaidTable({ stat }: { stat: ReturnType<typeof buildPaidStats> }) {
  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-semibold text-amber-300">직접 충전 (유료 하트)</p>
        <p className="text-xs text-muted-foreground">만료일 없는 유료 하트 보유 현황</p>
        <p className="mt-1 text-lg font-bold tabular-nums text-amber-300">
          현재 보유 합계: {stat.total.toLocaleString()}개
        </p>
      </div>
      {stat.rows.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">유료 하트 보유 유저 없음</p>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden text-xs">
          <div className="grid grid-cols-[1fr_1fr_auto] gap-0 bg-muted/40 px-3 py-2 font-semibold text-muted-foreground">
            <span>닉네임</span>
            <span>아이디</span>
            <span className="text-right">하트</span>
          </div>
          <div className="divide-y divide-border/50 max-h-56 overflow-y-auto">
            {stat.rows
              .sort((a, b) => b.hearts - a.hearts)
              .map((r, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-0 px-3 py-2 hover:bg-muted/20">
                  <span className="truncate">{r.nickname}</span>
                  <span className="truncate text-muted-foreground">{r.username}</span>
                  <span className="text-right font-semibold tabular-nums text-amber-300">{r.hearts}</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
