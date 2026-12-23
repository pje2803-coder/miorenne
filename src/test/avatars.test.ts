import { describe, expect, it } from "vitest";
import { AVATAR_PRESETS, resolveAvatar } from "@/lib/avatars";

describe("avatar presets", () => {
  it("offers five newly authored concept-specific SVG portraits", () => {
    const newPresets = [
      ["preset-1", "/presets/preset-1.svg"],
      ["preset-2", "/presets/preset-2.svg"],
      ["preset-3", "/presets/preset-3.svg"],
      ["preset-4", "/presets/preset-4.svg"],
      ["preset-5", "/presets/preset-5.svg"],
    ];
    expect(AVATAR_PRESETS.filter(({ key }) => key.startsWith("preset-")).map(({ key }) => key))
      .toEqual(newPresets.map(([key]) => key));
    for (const [key, src] of newPresets) {
      expect(AVATAR_PRESETS.find((preset) => preset.key === key)?.src).toBe(src);
      expect(resolveAvatar(`preset:${key}`)).toBe(src);
    }
  });

  it("keeps previously saved legacy avatar keys resolvable without offering them as new choices", () => {
    expect(resolveAvatar("preset:velvet-ijun")).toBeTruthy();
    expect(AVATAR_PRESETS.some(({ key }) => key === "velvet-ijun")).toBe(false);
  });
});
