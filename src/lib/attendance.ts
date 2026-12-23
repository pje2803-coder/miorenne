import { useEffect, useState } from "react";

export const ATTENDANCE_KEY = "velvet.attendance.v1";

export type AttendanceState = {
  /** ISO date string of last attendance check-in (YYYY-MM-DD) */
  lastAttendance: string | null;
  /** Extra ad watches today (max 3 per day) */
  adWatchesToday: number;
  /** ISO date of above counter — reset when date changes */
  adWatchDate: string | null;
};

const DEFAULT_STATE: AttendanceState = {
  lastAttendance: null,
  adWatchesToday: 0,
  adWatchDate: null,
};

let state: AttendanceState | null = null;
const listeners = new Set<() => void>();

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function readState(): AttendanceState {
  try {
    const raw = localStorage.getItem(ATTENDANCE_KEY);
    if (raw) return { ...DEFAULT_STATE, ...(JSON.parse(raw) as Partial<AttendanceState>) };
  } catch {}
  return { ...DEFAULT_STATE };
}

function getState(): AttendanceState {
  if (typeof window === "undefined") return { ...DEFAULT_STATE };
  if (!state) state = readState();
  return state;
}

function persist(next: AttendanceState) {
  try { localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(next)); } catch {}
}

function update(fn: (s: AttendanceState) => AttendanceState) {
  const next = fn(getState());
  persist(next);
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useAttendanceState(): AttendanceState {
  const [s, setS] = useState<AttendanceState>({ lastAttendance: "", adWatchesToday: 0, adWatchDate: "" });
  useEffect(() => {
    setS(getState());
    const cb = () => setS(getState());
    listeners.add(cb);
    return () => { listeners.delete(cb); };
  }, []);
  return s;
}

export const attendanceActions = {
  /** True if user has NOT yet checked in today */
  canAttendToday(): boolean {
    return getState().lastAttendance !== today();
  },
  /** Number of remaining ad watches today (max 3) */
  adWatchesLeft(): number {
    const s = getState();
    if (s.adWatchDate !== today()) return 3;
    return Math.max(0, 3 - s.adWatchesToday);
  },
  /** Record today's attendance check-in */
  recordAttendance() {
    update((s) => ({ ...s, lastAttendance: today() }));
  },
  /** Record one extra ad watch today */
  recordAdWatch() {
    update((s) => {
      const d = today();
      const same = s.adWatchDate === d;
      return {
        ...s,
        adWatchDate: d,
        adWatchesToday: same ? s.adWatchesToday + 1 : 1,
      };
    });
  },
  exportJson(): string {
    return JSON.stringify(getState(), null, 2);
  },
  importJson(raw: unknown) {
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      update(() => ({ ...DEFAULT_STATE, ...(raw as Partial<AttendanceState>) }));
    }
  },
  getState,
};
