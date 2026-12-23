import { describe, expect, it } from "vitest";
import { buildPollinationsUrl, buildPortraitPrompt, PORTRAIT_STYLE_SUFFIX, withPortraitStyle } from "@/lib/pollinations";

describe("pollinations", () => {
  it("requests a 512x680 portrait without the logo", () => {
    const url = new URL(buildPollinationsUrl("silver hair", 7));
    expect(url.origin).toBe("https://image.pollinations.ai");
    expect(url.searchParams.get("width")).toBe("512");
    expect(url.searchParams.get("height")).toBe("680");
    expect(url.searchParams.get("nologo")).toBe("true");
  });

  it("puts the URL-encoded prompt in the path", () => {
    expect(buildPollinationsUrl("silver hair, red eyes", 1)).toContain(
      "/prompt/silver%20hair%2C%20red%20eyes?",
    );
  });

  it("always asks for a handsome male character", () => {
    expect(buildPortraitPrompt("silver hair")).toMatch(/^handsome man, romance webtoon male lead portrait/);
  });

  it("uses polished webtoon style and varied scenes without forcing a red background", () => {
    const prompt = buildPortraitPrompt("silver hair");
    expect(prompt).toContain("refined semi-realistic Korean webtoon illustration");
    expect(prompt).toContain("a varied natural scene background");
    expect(prompt).toContain("avoid solid red backgrounds");
    expect(prompt).not.toContain("deep rose tones");
  });

  it("appends the fixed portrait style suffix only once", () => {
    expect(withPortraitStyle("silver hair")).toBe(`silver hair${PORTRAIT_STYLE_SUFFIX}`);
    const alreadyStyled = `silver hair${PORTRAIT_STYLE_SUFFIX}`;
    expect(withPortraitStyle(alreadyStyled)).toBe(alreadyStyled);
    expect(buildPortraitPrompt("silver hair")).toContain(PORTRAIT_STYLE_SUFFIX.slice(2));
  });
});
