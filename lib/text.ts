export function toSnippet(text: string, maxLength = 110): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= maxLength) return flat;
  const cut = flat.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s.,;:!?-]+$/, "")}…`;
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function toParagraphs(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => capitalize(line.trim()))
    .filter(Boolean);
}

export function initials(name: string): string {
  return name
    .split(/[\s.@_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export function countLabel(count: number, noun: string): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

export function authorLabel(userId: number): string {
  return `User ${userId}`;
}

export function postNumber(postId: number): string {
  return `No. ${String(postId).padStart(3, "0")}`;
}
