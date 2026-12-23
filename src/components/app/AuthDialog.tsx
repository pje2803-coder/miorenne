import { useRef, useState } from "react";
import { toast } from "sonner";
import { Mail, Eye, EyeOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { supabaseOAuthSignIn, supabaseEmailSignIn, supabaseEmailSignUp } from "@/lib/supabase";
import { loginWithSupabaseUser } from "@/lib/auth";

export interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: "login" | "signup";
}

export function AuthDialog({
  open,
  onOpenChange,
}: AuthDialogProps) {
  const [loading, setLoading] = useState<"kakao" | "google" | "email" | null>(null);
  const [tab, setTab] = useState<"social" | "email">("social");
  const [emailTab, setEmailTab] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);

  // 이메일 요청 rate limit: 60초에 3번까지
  const emailAttempts = useRef<number[]>([]);

  async function handleSocialLogin(provider: "kakao" | "google") {
    setLoading(provider);
    try {
      await supabaseOAuthSignIn(provider);
    } catch {
      const name = provider === "kakao" ? "카카오" : "Google";
      toast.error(`${name} 로그인에 실패했어요.`);
      setLoading(null);
    }
  }

  async function handleEmailAuth() {
    if (!email.trim() || !password.trim()) {
      toast.error("이메일과 비밀번호를 입력해 주세요.");
      return;
    }
    // 60초에 3번 초과 시 차단
    const now = Date.now();
    emailAttempts.current = emailAttempts.current.filter(t => now - t < 60_000);
    if (emailAttempts.current.length >= 3) {
      toast.error("잠깐 쉬어가요 ☕ 1분 후 다시 시도해 주세요.");
      return;
    }
    emailAttempts.current.push(now);
    setLoading("email");
    try {
      if (emailTab === "signup") {
        const res = await supabaseEmailSignUp(email.trim(), password);
        if (res.error) { toast.error(res.error); setLoading(null); return; }
        toast.success("가입 완료! 이메일로 인증 링크를 보냈어요.");
        setEmailTab("login");
      } else {
        const res = await supabaseEmailSignIn(email.trim(), password);
        if (res.error) { toast.error(res.error); setLoading(null); return; }
        if (res.user) {
          loginWithSupabaseUser({ id: res.user.id, email: res.user.email, provider: "email" } as Parameters<typeof loginWithSupabaseUser>[0]);
          toast.success("로그인됐어요!");
          onOpenChange(false);
        }
      }
    } catch {
      toast.error("오류가 발생했어요. 다시 시도해 주세요.");
    }
    setLoading(null);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm p-0 overflow-hidden border-0 shadow-2xl">
        <div className="relative h-[460px]">
          <img
            src="/login-bg.png"
            alt="Blue Rose"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 px-6 pb-6 pt-16"
            style={{ background: "linear-gradient(to top, rgba(0,0,20,0.92) 65%, transparent)" }}>

            {tab === "social" ? (
              <>
                <button
                  type="button"
                  disabled={loading !== null}
                  onClick={() => handleSocialLogin("google")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm px-4 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors shadow-sm active:scale-[0.99] disabled:opacity-60"
                >
                  <GoogleIcon className="size-5 shrink-0" />
                  <span>Google로 시작하기</span>
                </button>
                <button
                  type="button"
                  disabled={loading !== null}
                  onClick={() => setTab("email")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm px-4 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors shadow-sm active:scale-[0.99]"
                >
                  <Mail className="size-4 shrink-0" />
                  <span>이메일로 시작하기</span>
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                {/* 탭 */}
                <div className="flex rounded-lg overflow-hidden border border-white/20 mb-1">
                  <button type="button" onClick={() => setEmailTab("login")}
                    className={`flex-1 py-2 text-xs font-semibold transition-colors ${emailTab === "login" ? "bg-white/20 text-white" : "text-white/60 hover:text-white"}`}>
                    로그인
                  </button>
                  <button type="button" onClick={() => setEmailTab("signup")}
                    className={`flex-1 py-2 text-xs font-semibold transition-colors ${emailTab === "signup" ? "bg-white/20 text-white" : "text-white/60 hover:text-white"}`}>
                    회원가입
                  </button>
                </div>
                <input
                  type="email"
                  placeholder="이메일"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/50 outline-none focus:border-white/40"
                />
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    placeholder="비밀번호"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => { if(e.key === "Enter") handleEmailAuth(); }}
                    className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/50 outline-none focus:border-white/40 pr-10"
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white">
                    {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <button
                  type="button"
                  disabled={loading === "email"}
                  onClick={handleEmailAuth}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-glow px-4 py-3 text-sm font-semibold text-white hover:bg-rose-glow/80 transition-colors disabled:opacity-60"
                >
                  {loading === "email" ? "처리 중..." : emailTab === "login" ? "로그인" : "가입하기"}
                </button>
                <button type="button" onClick={() => setTab("social")}
                  className="text-xs text-white/50 hover:text-white/80 text-center mt-1">
                  ← 소셜 로그인으로 돌아가기
                </button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
  );
}
