import { describe, expect, it } from "vitest";
import { appendApprovedSetting, extractPlotProposals, stripPlotProposals } from "@/lib/plot-proposals";

describe("plot proposals", () => {
  it("extracts proposal text and removes proposal tags from the displayed reply", () => {
    const response = "*그가 잠시 생각한다.*\n\n“새 장면을 더해도 될까요?”\n\n[설정 수정 제안: 다음 장면에 서이준의 친구가 등장합니다.]";
    expect(extractPlotProposals(response)).toEqual(["다음 장면에 서이준의 친구가 등장합니다."]);
    expect(stripPlotProposals(response)).toBe("*그가 잠시 생각한다.*\n\n“새 장면을 더해도 될까요?”");
  });

  it("appends an approved setting to the end of the canon prompt", () => {
    expect(appendApprovedSetting("캐릭터와 세계관 설정", "  친구가 새로 등장한다. ")).toBe(
      "캐릭터와 세계관 설정\n[추가 확정 설정] 친구가 새로 등장한다.",
    );
    expect(appendApprovedSetting("", "새로운 약속")).toBe("[추가 확정 설정] 새로운 약속");
  });
});