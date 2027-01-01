import { useEffect, useState } from "react";
import { ADMIN_PASSWORD, isAdminModeEnabled, setAdminModeEnabled } from "./avatars";
import type { SupabaseUser } from "./supabase";

export type UserRole = "creator" | "user";

export const DEFAULT_HEARTS = 0;
/** 신규 가입/초기화 시 기본 지급 재화 — 정식 출시 전 이 숫자만 바꾸면 됩니다. */
export const INITIAL_HEARTS = 100;
/** 무료 하트 유효기간 (밀리초) */
export const FREE_HEART_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7일

export type FreeHeartBatch = {
  amount: number;
  expiresAt: number; // timestamp ms
  source: "attendance" | "ad";
};

export type UserAccount = {
  id: string;
  username: string;
  password: string;
  nickname: string;
  role: UserRole;
  provider?: "kakao" | "google" | "local";
  bio?: string;
  avatar?: string;
  hearts: number;
  /** 무료로 얻은 하트 배치 (유효기간 있음) */
  freeHearts?: FreeHeartBatch[];
  createdAt: number;
  /** Set true once adult identity verification is completed via an external provider. */
  adultVerified?: boolean;
  /** ISO timestamp when verification was completed. */
  adultVerifiedAt?: string;
};

export const CREATOR_ACCOUNT: UserAccount = {
  id: "creator",
  username: "creator",
  password: ADMIN_PASSWORD, // "velvet0123"
  nickname: "\ub85c\uc988 \uc791\uac00",
  role: "creator",
  bio: "벨벳 나이트 공식 세계관 및 캐릭터를 창작하는 전속 작가입니다.",
  avatar: "preset:lady",
  hearts: 9999,
  createdAt: 1700000000000,
};

const USERS_STORAGE_KEY = "miorenne.users.v1";
const CURRENT_USER_STORAGE_KEY = "miorenne.auth.current-user.v1";
const GUEST_HEARTS_STORAGE_KEY = "miorenne.guest-hearts.v1";
const GUEST_FREE_HEARTS_STORAGE_KEY = "miorenne.guest-free-hearts.v1";
const AUTH_EVENT_KEY = "miorenne:auth-change";

/** 만료된 무료 하트 제거 */
function cleanExpiredFreeHearts(batches: FreeHeartBatch[] | undefined): FreeHeartBatch[] {
  if (!batches || !Array.isArray(batches)) return [];
  const now = Date.now();
  return batches.filter((b) => b.expiresAt > now);
}

/** 무료 하트 총합 계산 */
function getTotalFreeHearts(batches: FreeHeartBatch[] | undefined): number {
  if (!batches) return 0;
  return batches.reduce((sum, b) => sum + b.amount, 0);
}

function safeGetStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage quota or disabled
  }
}

function safeRemoveStorage(key: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage error
  }
}

export function notifyAuthChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_EVENT_KEY));
  }
}

/** Supabase OAuth 로그인 후 UserAccount로 변환해서 저장 */
export function loginWithSupabaseUser(supabaseUser: SupabaseUser): void {
  const existing = safeGetStorage(CURRENT_USER_STORAGE_KEY);
  let parsed: UserAccount | null = null;
  if (existing) {
    try { parsed = JSON.parse(existing); } catch { /* ignore */ }
  }
  // 같은 Supabase ID면 기존 계정 유지 (하트 등 보존)
  if (parsed && parsed.id === supabaseUser.id) {
    notifyAuthChange();
    return;
  }
  const account: UserAccount = {
    id: supabaseUser.id,
    username: supabaseUser.email.split("@")[0],
    password: "",
    nickname: supabaseUser.user_metadata?.nickname ?? supabaseUser.email.split("@")[0],
    role: "user",
    bio: "",
    avatar: "preset:rose",
    hearts: INITIAL_HEARTS,
    createdAt: Date.now(),
  };
  safeSetStorage(CURRENT_USER_STORAGE_KEY, JSON.stringify(account));
  notifyAuthChange();
}

/** Get all registered users from localStorage, ensuring Creator account always exists. */
export function getRegisteredUsers(): UserAccount[] {
  const raw = safeGetStorage(USERS_STORAGE_KEY);
  let list: UserAccount[] = [];
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        list = parsed
          .filter(
            (u): u is UserAccount =>
              typeof u === "object" &&
              u !== null &&
              typeof u.id === "string" &&
              typeof u.username === "string" &&
              typeof u.password === "string",
          )
          .map((u) => ({
            ...u,
            hearts: typeof u.hearts === "number" ? u.hearts : DEFAULT_HEARTS,
          }));
      }
    } catch {
      list = [];
    }
  }

  // Ensure CREATOR_ACCOUNT is present
  const hasCreator = list.some(
    (u) => u.username.toLowerCase() === CREATOR_ACCOUNT.username.toLowerCase(),
  );
  if (!hasCreator) {
    list = [CREATOR_ACCOUNT, ...list];
  }

  return list;
}

/** Get currently authenticated user, or null if guest. */
export function getCurrentUser(): UserAccount | null {
  const raw = safeGetStorage(CURRENT_USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      typeof parsed.id === "string" &&
      typeof parsed.username === "string"
    ) {
      return {
        ...parsed,
        hearts: typeof (parsed as UserAccount).hearts === "number" ? (parsed as UserAccount).hearts : DEFAULT_HEARTS,
      } as UserAccount;
    }
  } catch {
    return null;
  }
  return null;
}

/** Log in with username and password. Supports alias "writer" or "author" for creator. */
export function login(
  usernameInput: string,
  passwordInput: string,
): { success: boolean; error?: string; user?: UserAccount } {
  const trimmedUser = usernameInput.trim();
  const trimmedPass = passwordInput.trim();

  if (!trimmedUser) {
    return { success: false, error: "아이디를 입력해 주세요." };
  }
  if (!trimmedPass) {
    return { success: false, error: "비밀번호를 입력해 주세요." };
  }

  const users = getRegisteredUsers();
  const lower = trimmedUser.toLowerCase();

  // Allow creator aliases
  const matched = users.find(
    (u) =>
      u.username.toLowerCase() === lower ||
      (u.role === "creator" && (lower === "writer" || lower === "author")),
  );

  if (!matched) {
    return { success: false, error: "존재하지 않는 아이디입니다." };
  }

  if (matched.password !== trimmedPass) {
    return { success: false, error: "비밀번호가 올바르지 않습니다." };
  }

  // Set admin mode automatically if Creator
  if (matched.role === "creator") {
    setAdminModeEnabled(true);
  }

  safeSetStorage(CURRENT_USER_STORAGE_KEY, JSON.stringify(matched));
  notifyAuthChange();
  return { success: true, user: matched };
}

/** Register a new reader account. */
export function signup(
  usernameInput: string,
  passwordInput: string,
  nicknameInput: string,
): { success: boolean; error?: string; user?: UserAccount } {
  const username = usernameInput.trim();
  const password = passwordInput.trim();
  const nickname = nicknameInput.trim();

  if (username.length < 2) {
    return { success: false, error: "아이디는 2글자 이상 입력해 주세요." };
  }
  if (password.length < 4) {
    return { success: false, error: "비밀번호는 4글자 이상 입력해 주세요." };
  }
  if (!nickname) {
    return { success: false, error: "닉네임을 입력해 주세요." };
  }

  const reserved = ["creator", "admin", "writer", "author", "벨벳작가", "운영자"];
  if (reserved.includes(username.toLowerCase())) {
    return { success: false, error: "‘" + username + "’은(는) 예약된 창작자/관리자 전용 아이디입니다." };
  }

  const users = getRegisteredUsers();
  if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    return { success: false, error: "이미 존재하는 아이디입니다." };
  }

  const newAccount: UserAccount = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    username,
    password,
    nickname,
    role: "user",
    bio: "벨벳 나이트의 로맨스 이야기를 즐기는 독자입니다.",
    hearts: INITIAL_HEARTS,
    createdAt: Date.now(),
  };

  const updatedUsers = [...users, newAccount];
  safeSetStorage(USERS_STORAGE_KEY, JSON.stringify(updatedUsers));
  safeSetStorage(CURRENT_USER_STORAGE_KEY, JSON.stringify(newAccount));
  notifyAuthChange();

  return { success: true, user: newAccount };
}

/** Update the current user's hearts by a delta (+n or -n). Clamped to >= 0. 무료 하트 먼저 소비. */
export function updateUserHearts(delta: number): number {
  const current = getCurrentUser();
  if (!current) return DEFAULT_HEARTS;
  
  // 만료된 무료 하트 정리
  current.freeHearts = cleanExpiredFreeHearts(current.freeHearts);
  
  if (delta < 0) {
    // 소비: 무료 하트 먼저, 만료 임박 순서로
    let remaining = -delta;
    if (current.freeHearts) {
      current.freeHearts.sort((a, b) => a.expiresAt - b.expiresAt);
      for (let i = 0; i < current.freeHearts.length && remaining > 0; i++) {
        const batch = current.freeHearts[i];
        const consume = Math.min(batch.amount, remaining);
        batch.amount -= consume;
        remaining -= consume;
      }
      current.freeHearts = current.freeHearts.filter((b) => b.amount > 0);
    }
    
    // 무료 하트로 충당 안 되면 일반 하트 차감
    if (remaining > 0) {
      current.hearts = Math.max(0, (current.hearts ?? DEFAULT_HEARTS) - remaining);
    }
  } else {
    // 충전: 일반 하트에 추가
    current.hearts = Math.max(0, (current.hearts ?? DEFAULT_HEARTS) + delta);
  }
  
  const totalHearts = (current.hearts ?? 0) + getTotalFreeHearts(current.freeHearts);
  safeSetStorage(CURRENT_USER_STORAGE_KEY, JSON.stringify(current));

  const users = getRegisteredUsers().map((u) => (u.id === current.id ? { ...current } : u));
  safeSetStorage(USERS_STORAGE_KEY, JSON.stringify(users));
  notifyAuthChange();
  return totalHearts;
}

/** Update the current user's nickname. Returns error string or null on success. */
export function updateNickname(nickname: string): string | null {
  const trimmed = nickname.trim();
  if (!trimmed) return "닉네임을 입력해 주세요.";
  if (trimmed.length < 2) return "닉네임은 2자 이상이어야 합니다.";
  if (trimmed.length > 20) return "닉네임은 20자 이하여야 합니다.";
  const current = getCurrentUser();
  if (!current) return "로그인이 필요합니다.";
  const updated = { ...current, nickname: trimmed };
  safeSetStorage(CURRENT_USER_STORAGE_KEY, JSON.stringify(updated));
  const users = getRegisteredUsers().map((u) => (u.id === current.id ? { ...u, nickname: trimmed } : u));
  safeSetStorage(USERS_STORAGE_KEY, JSON.stringify(users));
  notifyAuthChange();
  return null;
}

export function updateAvatar(avatar: string): string | null {
  const current = getCurrentUser();
  if (!current) return "로그인이 필요합니다.";
  const updated = { ...current, avatar };
  safeSetStorage(CURRENT_USER_STORAGE_KEY, JSON.stringify(updated));
  const users = getRegisteredUsers().map((u) => (u.id === current.id ? { ...u, avatar } : u));
  safeSetStorage(USERS_STORAGE_KEY, JSON.stringify(users));
  notifyAuthChange();
  return null;
}

/**
 * Mark the current user as adult-verified.
 * Call this ONLY after a successful server-side verification callback
 * (e.g. from a Vercel Serverless Function that validated the token from
 * KG이니시스 / NICE / 다날 등 본인확인 업체).
 * ⚠️ LEGAL NOTE: Storing this flag in localStorage only is not sufficient
 * for legal compliance. A backend server must validate and issue a signed
 * session token before calling this function.
 */
export function setAdultVerified(verified: boolean): void {
  const current = getCurrentUser();
  if (!current) return;
  const updated: UserAccount = {
    ...current,
    adultVerified: verified,
    adultVerifiedAt: verified ? new Date().toISOString() : undefined,
  };
  safeSetStorage(CURRENT_USER_STORAGE_KEY, JSON.stringify(updated));
  const users = getRegisteredUsers().map((u) => (u.id === current.id ? { ...updated } : u));
  safeSetStorage(USERS_STORAGE_KEY, JSON.stringify(users));
  notifyAuthChange();
}

/** 무료 하트 배치 추가 (10일 유효기간). attendance 또는 ad 소스. */
export function addFreeHearts(amount: number, source: "attendance" | "ad"): void {
  const current = getCurrentUser();
  if (current) {
    current.freeHearts = cleanExpiredFreeHearts(current.freeHearts);
    const batch: FreeHeartBatch = {
      amount,
      expiresAt: Date.now() + FREE_HEART_TTL_MS,
      source,
    };
    current.freeHearts = [...(current.freeHearts ?? []), batch];
    safeSetStorage(CURRENT_USER_STORAGE_KEY, JSON.stringify(current));
    const users = getRegisteredUsers().map((u) => (u.id === current.id ? { ...current } : u));
    safeSetStorage(USERS_STORAGE_KEY, JSON.stringify(users));
    notifyAuthChange();
  } else {
    // 게스트: 만료일 포함 배치로 저장
    const raw = safeGetStorage(GUEST_FREE_HEARTS_STORAGE_KEY);
    let batches: FreeHeartBatch[] = [];
    try { batches = JSON.parse(raw ?? "[]"); } catch { batches = []; }
    batches = cleanExpiredFreeHearts(batches);
    batches.push({ amount, expiresAt: Date.now() + FREE_HEART_TTL_MS, source });
    safeSetStorage(GUEST_FREE_HEARTS_STORAGE_KEY, JSON.stringify(batches));
    // 게스트 하트 카운트도 업데이트
    setGuestHearts(getGuestHearts() + amount);
    notifyAuthChange();
  }
}

/** 현재 유저의 무료 하트 배치 목록 반환 (만료된 것 제외). */
export function getFreeHeartBatches(): FreeHeartBatch[] {
  const current = getCurrentUser();
  if (current) {
    return cleanExpiredFreeHearts(current.freeHearts);
  }
  const raw = safeGetStorage(GUEST_FREE_HEARTS_STORAGE_KEY);
  try { return cleanExpiredFreeHearts(JSON.parse(raw ?? "[]")); } catch { return []; }
}

/** Directly set the current user's heart count. */
export function setHearts(count: number): void {
  const current = getCurrentUser();
  if (!current) return;
  const nextHearts = Math.max(0, count);
  current.hearts = nextHearts;
  safeSetStorage(CURRENT_USER_STORAGE_KEY, JSON.stringify(current));

  const users = getRegisteredUsers().map((u) => (u.id === current.id ? { ...u, hearts: nextHearts } : u));
  safeSetStorage(USERS_STORAGE_KEY, JSON.stringify(users));
  notifyAuthChange();
}

/** Get remaining guest hearts (for non-logged in users). Defaults to 30. */
export function getGuestHearts(): number {
  const raw = safeGetStorage(GUEST_HEARTS_STORAGE_KEY);
  if (!raw) return DEFAULT_HEARTS;
  const parsed = parseInt(raw, 10);
  return Number.isNaN(parsed) ? DEFAULT_HEARTS : parsed;
}

/** Set remaining guest hearts. */
export function setGuestHearts(count: number): void {
  safeSetStorage(GUEST_HEARTS_STORAGE_KEY, String(Math.max(0, count)));
  notifyAuthChange();
}

/** Consume 1 heart. Creator accounts never expend hearts. Returns true if allowed, false if insufficient. */
export function consumeHeart(): boolean {
  const current = getCurrentUser();
  if (current) {
    if (current.role === "creator") return true;
    if ((current.hearts ?? DEFAULT_HEARTS) <= 0) return false;
    updateUserHearts(-1);
    return true;
  }
  // Guest user
  const guestHearts = getGuestHearts();
  if (guestHearts <= 0) return false;
  setGuestHearts(guestHearts - 1);
  return true;
}

/** Instant Kakao or Google Social Login. */
export function loginWithSocial(
  provider: "kakao" | "google",
): { success: boolean; user: UserAccount } {
  const providerLabel = provider === "kakao" ? "카카오" : "Google";
  const users = getRegisteredUsers();

  let socialUser = users.find((u) => u.provider === provider);
  if (!socialUser) {
    // Generate a unique temporary nickname: "벨뷰_XXXX"
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    socialUser = {
      id: `${provider}-user-${Date.now()}`,
      username: `${provider}_user`,
      password: `social_${provider}_oauth`,
      nickname: `벨뷰_${suffix}`,
      role: "user",
      provider,
      bio: `${providerLabel} 간편 로그인으로 가입한 독자입니다.`,
      hearts: DEFAULT_HEARTS,
      createdAt: Date.now(),
    };
    safeSetStorage(USERS_STORAGE_KEY, JSON.stringify([...users, socialUser]));
  } else {
    if (typeof socialUser.hearts !== "number") {
      socialUser.hearts = DEFAULT_HEARTS;
    }
  }

  setAdminModeEnabled(false);
  safeSetStorage(CURRENT_USER_STORAGE_KEY, JSON.stringify(socialUser));
  notifyAuthChange();
  return { success: true, user: socialUser };
}

/** Quick 1-click login as Creator. */
export function quickLoginAsCreator(): { success: boolean; user: UserAccount } {
  setAdminModeEnabled(true);
  safeSetStorage(CURRENT_USER_STORAGE_KEY, JSON.stringify(CREATOR_ACCOUNT));
  notifyAuthChange();
  return { success: true, user: CREATOR_ACCOUNT };
}

/** Log out current account. */
export function logout(): void {
  const current = getCurrentUser();
  if (current?.role === "creator") {
    setAdminModeEnabled(false);
  }
  safeRemoveStorage(CURRENT_USER_STORAGE_KEY);
  notifyAuthChange();
}

let cachedUserRaw: string | null = null;
let cachedUser: UserAccount | null = null;

function getAuthSnapshot(): UserAccount | null {
  const raw = safeGetStorage(CURRENT_USER_STORAGE_KEY);
  if (raw === cachedUserRaw) {
    return cachedUser;
  }
  cachedUserRaw = raw;
  cachedUser = getCurrentUser();
  return cachedUser;
}

function subscribeAuth(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handler = () => callback();
  window.addEventListener(AUTH_EVENT_KEY, handler);
  window.addEventListener("storage", handler);

  return () => {
    window.removeEventListener(AUTH_EVENT_KEY, handler);
    window.removeEventListener("storage", handler);
  };
}

/** React hook for authentication state. */
export function useAuth() {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [adminMode, setAdminMode] = useState(false);
  const [guestAdultConfirmed, setGuestAdultConfirmed] = useState(false);

  useEffect(() => {
    setUser(getCurrentUser());
    setAdminMode(isAdminModeEnabled());
    setGuestAdultConfirmed(localStorage.getItem("miorenne.adult-confirmed.v1") === "1");

    const handler = () => {
      setUser(getCurrentUser());
      setAdminMode(isAdminModeEnabled());
      setGuestAdultConfirmed(localStorage.getItem("miorenne.adult-confirmed.v1") === "1");
    };
    window.addEventListener(AUTH_EVENT_KEY, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(AUTH_EVENT_KEY, handler);
      window.removeEventListener("storage", handler);
    };
  }, []);
  const freeHearts = user ? getTotalFreeHearts(cleanExpiredFreeHearts(user.freeHearts)) : getTotalFreeHearts(getFreeHeartBatches());
  const hearts = user ? ((user.hearts ?? DEFAULT_HEARTS) + freeHearts) : (getGuestHearts() + freeHearts);
  const isAdultVerified = Boolean(
    user?.role === "creator" || user?.adultVerified || guestAdultConfirmed,
  );
  const isCreator = user?.role === "creator";
  const isAdmin = Boolean(isCreator && adminMode);

  return {
    user,
    hearts,
    freeHearts,
    isLoggedIn: user !== null,
    isCreator,
    isAdmin,
    isAdultVerified,
    login,
    signup,
    loginWithSocial,
    logout,
    quickLoginAsCreator,
    updateUserHearts,
    addFreeHearts,
    getFreeHeartBatches,
    setHearts,
    setGuestHearts,
    consumeHeart,
    setAdultVerified,
  };
}
