export function requestSummary(category: string, note: string) {
  const text = `[${category}] ${note.trim()}`.trim();
  return { text, tooLong: text.length > 500 };
}

export function validContact(method: "email" | "phone", input: string) {
  const value = input.trim();
  if (value.length < 5 || value.length > 254) return false;
  if (method === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const digits = value.replace(/\D/g, "");
  return (
    /^\+?[\d ().-]+$/.test(value) && digits.length >= 7 && digits.length <= 15
  );
}
