export function extractSpecialCommands(prompt: string | readonly string[]): string[] {
  const text = typeof prompt === "string" ? prompt : prompt.join("\n");
  const commands = text.match(/![\p{L}\p{N}_-]+/gu) ?? [];
  return [...new Set(commands)];
}
