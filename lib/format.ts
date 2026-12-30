const DAY_MS = 24 * 60 * 60 * 1000;

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

export const formatDate = (date: Date) => dateFormat.format(date);

export const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export function formatInterval(days: number): string {
  if (days < 30) return count(days, "day");
  if (days < 365) return count(Math.round(days / 30), "month");
  return count(Math.round(days / 365), "year");
}

const daysUntil = (date: Date, now: Date) =>
  Math.max(1, Math.ceil((date.getTime() - now.getTime()) / DAY_MS));

/** When a card comes back, in words. */
export function dueLabel(card: { status: string; dueAt: Date }, now = new Date()): string {
  if (card.status === "suspended") return "Suspended";
  if (card.status === "new") return "New";
  if (card.dueAt <= now) return "Due now";
  return `Due in ${formatInterval(daysUntil(card.dueAt, now))}`;
}
