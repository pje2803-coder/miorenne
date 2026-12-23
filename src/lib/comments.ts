/**
 * 작품 댓글 — localStorage 기반 저장
 * 악의적 욕설/비방 감지 시 자동 블러 처리
 */

export interface WorkComment {
  id: string;
  workId: string;
  authorName: string;
  content: string;
  createdAt: number;
  isBlurred: boolean; // 악플 자동 블러
}

const LS_KEY = "bluerose.comments.v1";

/** 욕설·비방 패턴 — 감지 시 자동 블러 */
const TOXIC_PATTERNS = [
  "쓰레기", "병신", "개새끼", "씨발", "시발", "지랄", "미친놈", "미친년",
  "꺼져", "죽어", "재미없", "최악", "망했", "쓸모없", "바보", "멍청",
  "wtf", "trash", "garbage", "sucks", "stupid", "idiot", "ugly",
  "닥쳐", "꺼지세요", "삭제해", "고소",
];

function detectToxic(text: string): boolean {
  const lower = text.toLowerCase().replace(/\s/g, "");
  return TOXIC_PATTERNS.some((p) => lower.includes(p.toLowerCase()));
}

function load(): WorkComment[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as WorkComment[];
  } catch {
    return [];
  }
}

function save(comments: WorkComment[]): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(comments));
  } catch { /* noop */ }
}

export function getComments(workId: string): WorkComment[] {
  return load().filter((c) => c.workId === workId);
}

export function addComment(workId: string, authorName: string, content: string): WorkComment {
  const all = load();
  const comment: WorkComment = {
    id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    workId,
    authorName: authorName.trim() || "익명",
    content: content.trim(),
    createdAt: Date.now(),
    isBlurred: detectToxic(content),
  };
  all.push(comment);
  save(all);
  return comment;
}

export function deleteComment(commentId: string): void {
  const all = load().filter((c) => c.id !== commentId);
  save(all);
}

export function unblurComment(commentId: string): void {
  const all = load().map((c) =>
    c.id === commentId ? { ...c, isBlurred: false } : c
  );
  save(all);
}
