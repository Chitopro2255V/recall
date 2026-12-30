export type PageText = { page: number; text: string };
export type Chunk = { startPage: number; endPage: number; text: string };

const TARGET = 18_000; // ≈ 4.5k tokens of material per Gemini call
const OVERLAP = 500; // tail of the previous chunk, repeated so concepts
                     // sitting on a boundary don't get cut in half

/** Pages → paragraphs (the natural concept boundaries), hard-splitting giants. */
function toUnits({ page, text }: PageText): PageText[] {
  return text.split(/\n\s*\n/).flatMap((paragraph) => {
    const t = paragraph.trim();
    const parts: PageText[] = [];
    for (let i = 0; i < t.length; i += TARGET) parts.push({ page, text: t.slice(i, i + TARGET) });
    return parts;
  });
}

/** The last ~OVERLAP characters of a group, still split by page. */
function tail(units: PageText[]): PageText[] {
  const out: PageText[] = [];
  let room = OVERLAP;
  for (let i = units.length - 1; i >= 0 && room > 0; i--) {
    out.unshift({ page: units[i].page, text: units[i].text.slice(-room) });
    room -= units[i].text.length;
  }
  return out;
}

/** Joins paragraphs, marking where each page starts so the model can cite it. */
function toChunk(units: PageText[]): Chunk {
  let page: number | null = null;
  const text = units
    .map((u) => {
      const marker = u.page === page ? "" : `[Page ${u.page}]\n`;
      page = u.page;
      return marker + u.text;
    })
    .join("\n\n");
  return { startPage: units[0].page, endPage: units[units.length - 1].page, text };
}

export function chunkPages(pages: PageText[]): Chunk[] {
  const groups: PageText[][] = [];
  let group: PageText[] = [];
  let length = 0;

  for (const unit of pages.flatMap(toUnits)) {
    if (group.length > 0 && length + unit.text.length > TARGET) {
      groups.push(group);
      group = [];
      length = 0;
    }
    group.push(unit);
    length += unit.text.length;
  }
  if (group.length > 0) groups.push(group);

  return groups.map((g, i) => toChunk(i === 0 ? g : [...tail(groups[i - 1]), ...g]));
}
