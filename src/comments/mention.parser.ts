const MENTION_PATTERN = /@([a-zA-Z0-9_]+)/g;

/** Extract unique @username tokens from content (case-insensitive, without @). */
export function extractMentionUsernames(content: string): string[] {
  const seen = new Set<string>();
  const matches = content.matchAll(MENTION_PATTERN);
  for (const match of matches) {
    seen.add(match[1].toLowerCase());
  }
  return [...seen];
}
