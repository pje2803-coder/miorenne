import { describe, expect, it } from "vitest";
import { extractSpecialCommands } from "@/lib/chat-commands";

describe("extractSpecialCommands", () => {
  it("returns only unique exclamation commands present in the prompt", () => {
    expect(extractSpecialCommands("!상태창 !일기장\n!팬카페, !더쿠, !속마음, !에타 !상태창"))
      .toEqual(["!상태창", "!일기장", "!팬카페", "!더쿠", "!속마음", "!에타"]);
  });

  it("hides the command bar for prompts without commands", () => {
    expect(extractSpecialCommands("조용하고 다정한 성격의 캐릭터입니다." )).toEqual([]);
  });

  it("collects unique commands from multiple work prompt sections", () => {
    expect(extractSpecialCommands(["세계관에 !상태창", "명령어 안내: !일기\n!상태창"])).toEqual([
      "!상태창",
      "!일기",
    ]);
  });
});
