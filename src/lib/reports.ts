import { useEffect, useState } from "react";

export const REPORTS_KEY = "velvet.reports.v1";

export type ReportReason =
  | "sexual_violence"
  | "hate_discrimination"
  | "copyright"
  | "ai_error"
  | "etc";

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  sexual_violence: "부적절한 성적/폭력적 표현",
  hate_discrimination: "혐오 및 차별적 발언",
  copyright: "저작권 및 타인 권리 침해",
  ai_error: "AI 응답 오류 및 이상 출력",
  etc: "기타 (직접 입력)",
};

export type Report = {
  id: string;
  type: "chat" | "work";
  targetId: string;        // messageId or workId
  targetSummary: string;   // short preview text or work title
  reason: ReportReason;
  detail: string;
  reportedAt: number;
  status: "접수 완료";
  blurred: boolean;        // whether blur is currently active
};

export type ReportsState = {
  reports: Report[];
};

let state: ReportsState | null = null;
const listeners = new Set<() => void>();

function readState(): ReportsState {
  try {
    const raw = localStorage.getItem(REPORTS_KEY);
    if (raw) return JSON.parse(raw) as ReportsState;
  } catch {}
  return { reports: [] };
}

function getState(): ReportsState {
  if (typeof window === "undefined") return { reports: [] };
  if (!state) state = readState();
  return state;
}

function persist(next: ReportsState) {
  try {
    localStorage.setItem(REPORTS_KEY, JSON.stringify(next));
  } catch (e) {
    console.error("신고 데이터 저장 실패", e);
  }
}

function update(fn: (s: ReportsState) => ReportsState) {
  const next = fn(getState());
  persist(next);
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useReportsState(): ReportsState {
  const [s, setS] = useState<ReportsState>({ reports: [] });
  useEffect(() => {
    setS(getState());
    const cb = () => setS(getState());
    listeners.add(cb);
    return () => { listeners.delete(cb); };
  }, []);
  return s;
}

export function isBlurred(targetId: string): boolean {
  const s = getState();
  return s.reports.some((r) => r.targetId === targetId && r.blurred);
}

export const reportActions = {
  addReport(report: Omit<Report, "id" | "reportedAt" | "status" | "blurred">): Report {
    const full: Report = {
      ...report,
      id: `rpt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      reportedAt: Date.now(),
      status: "접수 완료",
      blurred: true,
    };
    update((s) => ({ reports: [full, ...s.reports] }));
    return full;
  },
  withdrawReport(reportId: string) {
    update((s) => ({
      reports: s.reports.filter((r) => r.id !== reportId),
    }));
  },
  toggleBlur(reportId: string) {
    update((s) => ({
      reports: s.reports.map((r) =>
        r.id === reportId ? { ...r, blurred: !r.blurred } : r
      ),
    }));
  },
  setBlurByTargetId(targetId: string, blurred: boolean) {
    update((s) => ({
      reports: s.reports.map((r) =>
        r.targetId === targetId ? { ...r, blurred } : r
      ),
    }));
  },
  exportJson(): string {
    return JSON.stringify(getState(), null, 2);
  },
  importJson(raw: unknown) {
    if (
      raw &&
      typeof raw === "object" &&
      !Array.isArray(raw) &&
      Array.isArray((raw as Record<string, unknown>)["reports"])
    ) {
      update(() => raw as ReportsState);
    }
  },
  getState,
};
