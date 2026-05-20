import sanitizeHtml from "sanitize-html";

export function stripHtmlToText(html: string | null | undefined): string {
  if (!html) return "";
  const cleaned = sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} });
  return cleaned.replace(/\s+/g, " ").trim();
}

export function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  if (maxChars <= 1) return text.slice(0, maxChars);
  return `${text.slice(0, maxChars - 1).trimEnd()}…`;
}

