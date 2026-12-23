/**
 * AdultVerifyGate
 *
 * Shown when a user tries to access 19+ content without adult verification.
 * This component is a UI placeholder that explains the verification requirement
 * and shows where to hook in a real identity-verification provider.
 *
 * ⚠️ LEGAL / COMPLIANCE NOTE (법적 요건):
 * -------------------------------------------
 * 국내 법령(청소년보호법, 정보통신망법)에 따라 성인 콘텐츠 서비스는
 * 공인된 본인확인기관을 통한 성인 인증이 필요합니다.
 *
 * 연동 가능한 국내 본인확인 업체:
 *   - KG이니시스 본인확인 (https://www.inicis.com)
 *   - NICE 본인인증 (https://www.niceid.co.kr)
 *   - 다날 본인확인 (https://www.danal.co.kr)
 *   - SKT/KT/LGU+ 통신사 인증
 *
 * 연동 절차:
 *   1. 위 업체 중 하나와 계약 및 사이트 등록
 *   2. Vercel Serverless Function (api/verify-adult.ts) 구현:
 *      - 클라이언트에서 받은 인증 토큰을 업체 API로 검증
 *      - 검증 성공 시 서명된 JWT 또는 세션 발급
 *   3. 클라이언트는 서버 응답 후 setAdultVerified(true) 호출
 *
 * 현재 상태: 연동 준비 완료 구조 (실제 업체 계약 후 api/ 파일 구현 필요)
 */

import { ShieldAlert, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

interface AdultVerifyGateProps {
  /** Called when the user successfully completes verification (server callback). */
  onVerified?: () => void;
  /** Whether to show as a full-page block or an inline notice. */
  variant?: "page" | "inline";
}

export function AdultVerifyGate({ onVerified: _onVerified, variant = "page" }: AdultVerifyGateProps) {
  const { isLoggedIn } = useAuth();

  const content = (
    <div className="flex flex-col items-center gap-5 text-center max-w-sm mx-auto px-6 py-10">
      <div className="rounded-full bg-rose-500/10 border border-rose-500/30 p-4">
        <ShieldAlert className="size-8 text-rose-400" />
      </div>

      <div className="space-y-1.5">
        <h2 className="font-display text-lg font-bold">19세 이용가 콘텐츠</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          이 콘텐츠는 성인(만 19세 이상)만 이용할 수 있습니다.
          {isLoggedIn
            ? " 성인 본인인증을 완료하면 이용할 수 있어요."
            : " 로그인 후 성인 본인인증을 완료해 주세요."}
        </p>
      </div>

      {/* 본인인증 버튼 — 실제 업체 연동 시 이 버튼에 팝업/리디렉션 로직 추가 */}
      <div className="w-full space-y-2">
        <Button
          type="button"
          className="w-full bg-gradient-rose text-primary-foreground shadow-rose"
          disabled
          title="성인 본인인증 업체 계약 후 활성화됩니다"
        >
          성인 본인인증 (준비 중)
        </Button>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          ※ 국내 공인 본인확인기관(KG이니시스·NICE·다날 등) 연동 후 이용 가능합니다.
          서비스 운영자에게 문의해 주세요.
        </p>
      </div>

      {/* 법적 안내 */}
      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-left w-full">
        <p className="text-[11px] text-amber-400/90 leading-relaxed">
          <strong>🔒 법적 안내</strong><br />
          성인 콘텐츠 서비스는 청소년보호법 및 정보통신망법에 따라
          공인된 성인 본인확인이 필요합니다.
          본인확인 없이 성인 콘텐츠에 접근하는 행위는 금지됩니다.
        </p>
      </div>

      <a
        href="https://www.mogef.go.kr/kps/olb/kps_olb_s001d.do"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-[11px] text-muted-foreground/60 hover:text-muted-foreground transition-colors"
      >
        청소년보호정책 확인 <ExternalLink className="size-3" />
      </a>
    </div>
  );

  if (variant === "inline") return content;

  return (
    <div className="flex h-dvh flex-col items-center justify-center bg-background">
      {content}
    </div>
  );
}
