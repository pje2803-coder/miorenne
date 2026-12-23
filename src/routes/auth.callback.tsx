import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { saveSession } from "@/lib/supabase";
import { loginWithSupabaseUser } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallbackPage,
});

const SUPABASE_URL = "https://lsuatzoaxcvalzlwehfs.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxzdWF0em9heGN2YWx6bHdlaGZzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczMDE1NzUsImV4cCI6MjExMjg3NzU3NX0.ZS4ZlLHN6lT2GkAMEFeAIvm8TlUhblTyqmdLsLe4bOg";

function AuthCallbackPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "error">("loading");

  useEffect(() => {
    const hash = window.location.hash;
    const search = window.location.search;

    // 방법 1: URL 해시에 access_token이 있는 경우 (implicit flow)
    if (hash && hash.includes("access_token")) {
      const params = new URLSearchParams(hash.substring(1));
      const accessToken = params.get("access_token");
      if (accessToken) {
        fetch(`${SUPABASE_URL}/auth/v1/user`, {
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${accessToken}`,
          },
        })
          .then((r) => r.json())
          .then((user) => {
            if (user?.id) {
              saveSession(accessToken, user);
              loginWithSupabaseUser(user);
              toast.success(`환영합니다! 🌹`);
              navigate({ to: "/" });
            } else {
              setStatus("error");
              toast.error("로그인에 실패했어요.");
              navigate({ to: "/" });
            }
          });
        return;
      }
    }

    // 방법 2: code 파라미터가 있는 경우 (PKCE flow)
    const params = new URLSearchParams(search);
    const code = params.get("code");
    if (code) {
      fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=pkce`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ auth_code: code }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data?.access_token && data?.user) {
            saveSession(data.access_token, data.user);
            loginWithSupabaseUser(data.user);
            toast.success(`환영합니다! 🌹`);
            navigate({ to: "/" });
          } else {
            setStatus("error");
            toast.error(data?.error_description ?? "로그인에 실패했어요.");
            navigate({ to: "/" });
          }
        });
      return;
    }

    // 둘 다 없으면 실패
    setStatus("error");
    toast.error("로그인 코드가 없어요.");
    setTimeout(() => navigate({ to: "/" }), 2000);
  }, [navigate]);

  return (
    <div className="flex h-dvh items-center justify-center bg-background">
      {status === "loading" ? (
        <p className="text-sm text-muted-foreground animate-pulse">로그인 처리 중...</p>
      ) : (
        <p className="text-sm text-destructive">로그인 실패. 돌아가는 중...</p>
      )}
    </div>
  );
}
