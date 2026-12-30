import { describe, it, expect } from "vitest";
import { cardSchema, cleanCards } from "./cards";
import type { GeneratedCard } from "./card-types";

const chunk = { startPage: 3, endPage: 5 };
const basic = (over: Partial<GeneratedCard> = {}): GeneratedCard => ({
  type: "basic", front: "What is a cell?", back: "The unit of life.", sourcePage: 4, ...over,
});
const quiz = (over: Partial<GeneratedCard> = {}): GeneratedCard => ({
  type: "mc", front: "Unit of capacitance?", back: "Farad", options: ["Henry", "Ohm", "Farad", "Tesla"],
  correctIndex: 2, sourcePage: 4, ...over,
});

describe("cleanCards", () => {
  it("drops one bad card instead of failing the whole batch", () => {
    const good = basic();
    expect(cleanCards([good, basic({ back: "x".repeat(1500) }), basic({ front: "   " })], chunk)).toEqual([good]);
  });

  it("drops quiz questions that can't be answered", () => {
    const cards = [
      quiz({ correctIndex: 7 }),
      quiz({ options: ["Farad"], correctIndex: 0 }),
      quiz({ options: ["Farad", "Ohm", "farad ", "Tesla"], correctIndex: 0 }),
    ];
    expect(cleanCards(cards, chunk)).toEqual([]);
  });

  it("trims text", () => {
    expect(cleanCards([basic({ front: "  Q? ", back: " A \n" })], chunk)[0]).toMatchObject({ front: "Q?", back: "A" });
  });

  it("replaces page numbers outside the material with the chunk's first page", () => {
    const pages = cleanCards([basic({ sourcePage: 5 }), basic({ sourcePage: 99 }), basic({ sourcePage: 0 })], chunk);
    expect(pages.map((c) => c.sourcePage)).toEqual([5, 3, 3]);
  });
});

describe("cardSchema", () => {
  it("rejects blank text and an answer that points at no option", () => {
    expect(cardSchema.safeParse(basic({ front: "  " })).success).toBe(false);
    expect(cardSchema.safeParse(quiz({ correctIndex: 4 })).success).toBe(false);
    expect(cardSchema.safeParse(quiz()).success).toBe(true);
  });
});
