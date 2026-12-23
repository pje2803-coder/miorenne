export function extractPlotProposals(content: string): string[] {
  return [...content.matchAll(/\[설정 수정 제안:\s*([^\]]+)\]/g)]
    .map((match) => match[1]?.trim() ?? "")
    .filter(Boolean);
}

export function stripPlotProposals(content: string): string {
  return content.replace(/\s*\[설정 수정 제안:\s*[^\]]+\]\s*/g, "\n\n").trim();
}

export function appendApprovedSetting(systemPrompt: string, proposal: string): string {
  const existing = systemPrompt.trimEnd();
  const separator = existing ? "\n" : "";
  return `${existing}${separator}[추가 확정 설정] ${proposal.trim()}`;
}
