import { describe, it, expect } from "vitest";
import { detectLanguage, languageRule } from "./language";

const ES = "El promedio de notas mínimo es de 75 puntos y los aspirantes a las becas de pregrado deben tener una edad de 17 a 30 años. La universidad revisa el expediente con la documentación completa del estudiante. ";
const EN = "The applicant must submit the form to the embassy and wait for a reply. This is the list of documents that are required. ";

describe("detectLanguage", () => {
  it.each([
    ["Spanish", ES],
    ["English", EN],
    ["Portuguese", "O candidato não paga a inscrição, e os documentos das universidades são enviados com uma carta em português ao consulado."],
    ["French", "Le candidat envoie les documents avec une lettre, et la réponse est publiée sur le site dans le mois pour les étudiants."],
    ["German", "Der Antrag ist mit einem Brief an die Botschaft zu senden, und das Ergebnis wird nicht vor dem Sommer von der Schule mitgeteilt."],
    ["Italian", "Il candidato invia la domanda per la borsa, che è della scuola, e gli studenti sono informati di una scelta nel mese."],
  ])("recognizes %s", (name, text) => expect(detectLanguage(text)?.name).toBe(name));

  it("goes by the whole document when part of it is in another language", () => {
    expect(detectLanguage(ES.repeat(3) + EN)?.name).toBe("Spanish");
  });

  it("leaves it to the AI when it isn't sure", () => {
    expect(detectLanguage("我們學校的學生每天都要上課，也要寫作業。 The end of the story.")).toBeUndefined();
    expect(detectLanguage("x = 3, y = 4, F = ma, el = 2. ")).toBeUndefined();
  });
});

it("languageRule names the language when it's known", () => {
  expect(languageRule(detectLanguage(ES))).toContain("in Spanish");
  expect(languageRule()).toContain("main language of the material");
});
