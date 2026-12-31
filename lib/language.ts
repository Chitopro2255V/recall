export type Language = { name: string; labels: [yes: string, no: string] };

/** Very common words that tell these languages apart from each other. */
const LANGUAGES: (Language & { words: Set<string> })[] = [
  { name: "English", labels: ["True", "False"], words: "the of and to is are with for that this" },
  { name: "Spanish", labels: ["Verdadero", "Falso"], words: "el los las del con una es su al más" },
  { name: "Portuguese", labels: ["Verdadeiro", "Falso"], words: "o os das dos com uma não em ao são" },
  { name: "French", labels: ["Vrai", "Faux"], words: "le les des et est dans pour avec sur du" },
  { name: "German", labels: ["Wahr", "Falsch"], words: "der die das und ist mit für von nicht ein" },
  { name: "Italian", labels: ["Vero", "Falso"], words: "il gli di che è della sono per nel una" },
].map((l) => ({ ...l, labels: l.labels as [string, string], words: new Set(l.words.split(" ")) }));

/**
 * The main language of a document. It's decided once for the whole text, so
 * every part of a deck comes out in the same language even if one part quotes
 * another. Undefined when it isn't clear, or isn't one of LANGUAGES.
 */
export function detectLanguage(text: string): Language | undefined {
  // Chinese, Russian and so on: a few Latin words shouldn't decide.
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0;
  if (latin < letters / 2) return undefined;

  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const [best, second] = LANGUAGES.map((language) => ({
    language,
    hits: words.filter((w) => language.words.has(w)).length,
  })).sort((a, b) => b.hits - a.hits);

  const clear = best.hits >= 5 && best.hits >= words.length * 0.05 && best.hits >= second.hits * 1.5;
  return clear ? best.language : undefined;
}

/** The instruction that sets the language of the cards. */
export const languageRule = (language?: Language) =>
  language
    ? `- Write everything in ${language.name}, the language of the document, even if a passage is in another language. Keep names and foreign terms as they appear.`
    : `- Write everything in the main language of the material, not in the language of these instructions.`;
