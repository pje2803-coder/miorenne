import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type TabKey = "terms" | "privacy" | "policy";

const TABS: { key: TabKey; label: string }[] = [
  { key: "terms", label: "이용약관" },
  { key: "privacy", label: "개인정보처리방침" },
  { key: "policy", label: "운영정책" },
];

interface TermsModalProps {
  open: boolean;
  onClose: () => void;
  defaultTab?: TabKey;
}

export function TermsModal({ open, onClose, defaultTab = "terms" }: TermsModalProps) {
  const [tab, setTab] = useState<TabKey>(defaultTab);

  // defaultTab이 바뀌면 탭도 갱신
  if (open && tab !== defaultTab && !open) setTab(defaultTab);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg gap-0 p-0 overflow-hidden max-h-[85dvh] flex flex-col">
        <DialogHeader className="px-5 pt-5 pb-3 shrink-0">
          <DialogTitle className="text-base font-bold">약관 및 정책</DialogTitle>
        </DialogHeader>

        {/* 탭 헤더 */}
        <div className="flex border-b border-border shrink-0">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                "flex-1 py-2.5 text-xs font-semibold transition-colors",
                tab === t.key
                  ? "border-b-2 border-rose-500 text-rose-400"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 내용 */}
        <div className="overflow-y-auto flex-1 px-5 py-5 text-[13px] leading-relaxed text-foreground/90 space-y-4">
          {tab === "terms" && <TermsContent />}
          {tab === "privacy" && <PrivacyContent />}
          {tab === "policy" && <PolicyContent />}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ──────────────────────────────────────────────────── */

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <h3 className="font-semibold text-sm text-foreground">{title}</h3>
      <div className="text-muted-foreground space-y-1">{children}</div>
    </div>
  );
}

export function TermsContent() {
  return (
    <>
      <p className="text-xs text-muted-foreground">시행일: 2025년 1월 1일 · 최종 개정: 2026년 12월 10일</p>

      <Section title="제1조 (목적)">
        <p>본 약관은 DEAR NINE(이하 '서비스')가 제공하는 AI 로맨스 채팅 서비스의 이용 조건 및 절차, 이용자와 서비스 간의 권리·의무 및 책임 사항을 규정함을 목적으로 합니다.</p>
      </Section>

      <Section title="제2조 (이용 대상)">
        <p>본 서비스는 만 19세 이상 성인만 이용하실 수 있습니다. 미성년자는 이용하실 수 없습니다.</p>
      </Section>

      <Section title="제3조 (서비스 이용)">
        <p>서비스는 AI 캐릭터와의 채팅, 작품 열람, 창작 기능을 제공합니다. 사용자는 본 서비스를 통해 생성된 콘텐츠의 저작권 및 책임이 본인에게 있음에 동의합니다.</p>
      </Section>

      <Section title="제4조 (금지 행위)">
        <p>다음 행위는 엄격히 금지됩니다.</p>
        <ul className="list-disc list-inside space-y-0.5 ml-1">
          <li>타인의 저작권·초상권 침해 콘텐츠 생성</li>
          <li>혐오·차별·폭력을 조장하는 표현</li>
          <li>청소년 유해 성적 콘텐츠 생성 및 유포</li>
          <li>서비스 시스템 취약점 악용 또는 비정상적 접근</li>
        </ul>
      </Section>

      <Section title="제5조 (서비스 중단 및 변경)">
        <p>서비스는 운영상 필요에 따라 사전 고지 없이 일부 또는 전체 기능을 변경·중단할 수 있습니다. 이로 인한 직접적 손해에 대해 고의·과실이 없는 한 책임을 지지 않습니다.</p>
      </Section>

      <Section title="제6조 (준거법 및 관할)">
        <p>본 약관은 대한민국 법률에 따라 해석되며, 분쟁 발생 시 서비스 운영자 소재지 관할 법원을 전속 관할로 합니다.</p>
      </Section>

      <Section title="제7조 (이용문의)">
        <p>서비스 이용 관련 문의는 아래 이메일로 접수해 주세요.</p>
        <p className="mt-1"><a href="mailto:dearnineofficial@gmail.com" className="text-[#F5EFE6] underline">dearnineofficial@gmail.com</a></p>
      </Section>
    </>
  );
}

export function PrivacyContent() {
  return (
    <>
      <p className="text-xs text-muted-foreground">시행일: 2025년 1월 1일 · 최종 개정: 2026년 12월 10일</p>

      <div className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm font-medium text-[#F5EFE6] leading-relaxed">
        🔒 DEAR NINE는 회원가입 정보(이메일, 닉네임)를 보안 서버에 저장합니다. 대화 내역, 작품 설정 등 앱 데이터는 사용자의 기기 브라우저 내부에만 저장되며 외부로 전송되지 않습니다.
      </div>

      <Section title="제1조 (수집하는 개인정보)">
        <p>본 서비스는 회원가입 시 이메일 주소와 닉네임을 수집합니다. 선택한 AI 모델, 대화 내역, 앱 설정 등은 사용자 기기의 브라우저 로컬 저장소에만 저장되며, 외부 서버로 전송되지 않습니다.</p>
      </Section>

      <Section title="제2조 (AI 대화 데이터)">
        <p>AI 채팅 내용은 사용자 기기의 브라우저에만 저장됩니다. 사용자가 직접 삭제하거나 브라우저 데이터를 초기화하면 복구가 불가능합니다.</p>
      </Section>

      <Section title="제3조 (광고 서비스)">
        <p>
          본 서비스는 <a className="underline text-[#F7E8E5]" href="https://policies.google.com/technologies/ads?hl=ko" target="_blank" rel="noreferrer">구글 애드센스(Google AdSense)</a>{" "}
          또는 <a className="underline text-[#F7E8E5]" href="https://adfit.kakao.com/legal/page/terms" target="_blank" rel="noreferrer">카카오 애드핏(Kakao AdFit)</a> 광고를 표시할 수 있으며,
          각 광고 플랫폼은 쿠키 등을 통해 별도의 데이터를 수집할 수 있습니다.
          맞춤 광고가 싫다면{" "}
          <a className="underline text-[#F7E8E5]" href="https://adssettings.google.com/?hl=ko" target="_blank" rel="noreferrer">구글 광고 설정</a>에서 끌 수 있고,
          자세한 내용은{" "}
          <a className="underline text-[#F7E8E5]" href="https://policies.google.com/technologies/partner-sites?hl=ko" target="_blank" rel="noreferrer">구글 파트너 사이트 정책</a>을 확인하세요.
        </p>
      </Section>

      <Section title="제4조 (데이터 삭제)">
        <p>사용자는 브라우저 설정에서 localStorage 데이터를 직접 삭제하여 모든 개인 정보를 완전히 제거할 수 있습니다.</p>
      </Section>

      <Section title="제5조 (문의)">
        <p>개인정보 관련 문의는 아래 이메일로 접수해 주세요.</p>
        <p className="mt-1"><a href="mailto:dearnineofficial@gmail.com" className="text-[#F5EFE6] underline">dearnineofficial@gmail.com</a></p>
      </Section>
    </>
  );
}

export function PolicyContent() {
  return (
    <>
      <p className="text-xs text-muted-foreground">시행일: 2025년 1월 1일 · 최종 개정: 2026년 12월 10일</p>

      <div className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm font-medium text-[#F5EFE6] leading-relaxed">
        🔞 본 서비스는 만 19세 이상 성인 이용가 서비스입니다.
      </div>

      <Section title="1. 연령 기준 및 콘텐츠 등급">
        <ul className="list-disc list-inside space-y-0.5 ml-1">
          <li><strong className="text-foreground">19세 이용가</strong>: 성인 로맨스 및 성적 표현이 포함된 콘텐츠</li>
          <li><strong className="text-foreground">15세 이용가</strong>: 가벼운 로맨틱 표현, 갈등·긴장감이 포함된 스토리</li>
          <li><strong className="text-foreground">전체 이용가(ALL)</strong>: 모든 연령대가 이용 가능한 순수 로맨스 콘텐츠</li>
        </ul>
      </Section>

      <Section title="2. 금지 콘텐츠">
        <p>아래 유형의 콘텐츠는 AI 대화 생성 및 작품 창작에서 엄격히 금지됩니다.</p>
        <ul className="list-disc list-inside space-y-0.5 ml-1">
          <li>미성년자를 대상으로 한 성적 표현</li>
          <li>특정 개인·집단에 대한 혐오·차별·폭력 조장</li>
          <li>타인의 저작물을 무단 도용하는 콘텐츠</li>
          <li>실존 인물 또는 타 작품 캐릭터의 무단 사용</li>
          <li>자해·자살을 미화하거나 조장하는 표현</li>
        </ul>
      </Section>

      <Section title="3. 신고 및 블러 처리 기준">
        <p>다음 사유에 해당하는 콘텐츠는 신고 접수 즉시 블러(가림) 처리됩니다.</p>
        <ul className="list-disc list-inside space-y-0.5 ml-1">
          <li>부적절한 성적·폭력적 표현</li>
          <li>혐오 및 차별적 발언</li>
          <li>저작권 및 타인 권리 침해</li>
          <li>AI 응답 오류 및 이상 출력</li>
        </ul>
        <p className="mt-1">신고된 콘텐츠는 사용자 기기에서 즉시 블러 처리되며, '내용 보기' 버튼으로 직접 해제할 수 있습니다. 신고 철회 시 블러가 해제됩니다.</p>
      </Section>

      <Section title="4. 계정 및 이용 제한">
        <p>운영 정책을 반복적으로 위반하는 경우 서비스 이용이 제한될 수 있습니다. 이의 신청은 서비스 내 문의 채널을 통해 접수하세요.</p>
      </Section>

      <Section title="5. 정책 변경 안내">
        <p>운영 정책은 서비스 개선 및 법령 변경에 따라 사전 고지 후 변경될 수 있습니다.</p>
      </Section>
    </>
  );
}
