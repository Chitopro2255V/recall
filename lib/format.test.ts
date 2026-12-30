import { describe, it, expect } from "vitest";
import { count, dueLabel, formatInterval } from "./format";

const now = new Date("2026-01-10T12:00:00Z");
const inDays = (d: number) => new Date(now.getTime() + d * 86_400_000);

describe("formatInterval", () => {
  it("picks a readable unit", () => {
    expect([1, 6, 29, 38, 90, 365, 730].map(formatInterval)).toEqual([
      "1 day", "6 days", "29 days", "1 month", "3 months", "1 year", "2 years",
    ]);
  });
});

describe("dueLabel", () => {
  it("tells new, due and upcoming cards apart", () => {
    expect(dueLabel({ status: "new", dueAt: inDays(-1) }, now)).toBe("New");
    expect(dueLabel({ status: "review", dueAt: inDays(-1) }, now)).toBe("Due now");
    expect(dueLabel({ status: "review", dueAt: inDays(0.2) }, now)).toBe("Due in 1 day");
    expect(dueLabel({ status: "review", dueAt: inDays(6) }, now)).toBe("Due in 6 days");
    expect(dueLabel({ status: "suspended", dueAt: inDays(-1) }, now)).toBe("Suspended");
  });
});

describe("count", () => {
  it("handles the singular", () => {
    expect([count(1, "card"), count(0, "card"), count(3, "card")]).toEqual(["1 card", "0 cards", "3 cards"]);
  });
});
