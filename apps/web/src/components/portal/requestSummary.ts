export function requestSummary(category: string, note: string) {
  const text = `[${category}] ${note.trim()}`.trim();
  return { text, tooLong: text.length > 500 };
}
