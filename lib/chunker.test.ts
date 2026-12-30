import { describe, it, expect } from "vitest";
import { chunkPages } from "./chunker";

const page = (n: number, text: string) => ({ page: n, text });

describe("page markers", () => {
  it("labels every page, so the model can cite where an answer appears", () => {
    const [chunk] = chunkPages([page(1, "Cells divide."), page(2, "DNA replicates.")]);
    expect(chunk.text).toBe("[Page 1]\nCells divide.\n\n[Page 2]\nDNA replicates.");
    expect(chunk).toMatchObject({ startPage: 1, endPage: 2 });
  });

  it("writes one marker per page, not one per paragraph", () => {
    const [chunk] = chunkPages([page(4, "One.\n\nTwo.\n\nThree.")]);
    expect(chunk.text.match(/\[Page 4\]/g)).toHaveLength(1);
  });

  it("skips pages without text", () => {
    const [chunk] = chunkPages([page(1, "  "), page(2, "Text.")]);
    expect(chunk).toMatchObject({ startPage: 2, endPage: 2 });
  });
});

describe("splitting", () => {
  const long = Array.from({ length: 12 }, (_, i) => page(i + 1, `P${i + 1} ` + "word ".repeat(800)));

  it("splits long documents and covers every page", () => {
    const chunks = chunkPages(long);
    expect(chunks.length).toBeGreaterThan(1);
    const text = chunks.map((c) => c.text).join("");
    for (const p of long) expect(text).toContain(`P${p.page} `);
  });

  it("repeats the end of the previous chunk, labelled with its own page", () => {
    const [first, second] = chunkPages(long);
    expect(second.startPage).toBe(first.endPage);
    expect(second.text.startsWith(`[Page ${first.endPage}]\n`)).toBe(true);
  });

  it("hard-splits a single paragraph larger than a chunk without losing text", () => {
    const chunks = chunkPages([page(1, "a".repeat(40_000))]);
    expect(chunks.length).toBeGreaterThan(2);
    const letters = chunks.reduce((n, c) => n + (c.text.match(/a/g)?.length ?? 0), 0);
    expect(letters).toBeGreaterThanOrEqual(40_000);
  });

  it("returns nothing for an empty document", () => {
    expect(chunkPages([])).toEqual([]);
  });
});
