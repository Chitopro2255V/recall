import { describe, it, expect } from "vitest";
import { allowedRatings, currentCard, startSession, studyReducer, type SessionAction, type SessionState } from "./study-session";
import type { StudyCard } from "./card-types";

const base = { ease: 2.5, intervalDays: 0, reps: 0, lapses: 0 };
const basic = (id: string): StudyCard => ({
  id, type: "basic", front: `Q${id}`, back: `A${id}`, options: null, correctIndex: null, ...base,
});
const quiz = (id: string): StudyCard => ({
  id, type: "mc", front: `Q${id}`, back: "b", options: ["a", "b", "c", "d"], correctIndex: 1, ...base,
});
const play = (state: SessionState, ...actions: SessionAction[]) => actions.reduce(studyReducer, state);

describe("flashcards", () => {
  it("can't be rated before the answer is shown", () => {
    const s = startSession([basic("1")]);
    expect(allowedRatings(s)).toEqual([]);
    expect(play(s, { type: "rate", rating: "good" })).toEqual(s);
  });

  it("shows the next card face up after a rating", () => {
    const s = play(startSession([basic("1"), basic("2")]), { type: "flip" }, { type: "rate", rating: "good" });
    expect(currentCard(s)?.id).toBe("2");
    expect(s.revealed).toBe(false);
    expect(s.tally.good).toBe(1);
  });

  it("brings an 'again' card back at the end, with its schedule already reset", () => {
    const learned = { ...basic("1"), reps: 3, intervalDays: 15 };
    const s = play(startSession([learned, basic("2")]), { type: "flip" }, { type: "rate", rating: "again" });
    expect(s.queue.map((c) => c.id)).toEqual(["1", "2", "1"]);
    expect(s.queue[2]).toMatchObject({ reps: 0, intervalDays: 1, lapses: 1 });
  });

  it("ends when the queue runs out", () => {
    const s = play(startSession([basic("1")]), { type: "flip" }, { type: "rate", rating: "easy" });
    expect(currentCard(s)).toBeUndefined();
  });
});

describe("quiz cards", () => {
  it("can't be flipped to peek at the answer", () => {
    const s = startSession([quiz("1")]);
    expect(play(s, { type: "flip" })).toEqual(s);
  });

  it("a wrong answer can only be rated 'again'", () => {
    const s = play(startSession([quiz("1")]), { type: "choose", option: 3 });
    expect(s).toMatchObject({ revealed: true, choice: 3, correct: 0 });
    expect(allowedRatings(s)).toEqual(["again"]);
    expect(play(s, { type: "rate", rating: "easy" })).toEqual(s);
  });

  it("a right answer is rated by how hard it felt", () => {
    const s = play(startSession([quiz("1")]), { type: "choose", option: 1 });
    expect(s.correct).toBe(1);
    expect(allowedRatings(s)).toEqual(["hard", "good", "easy"]);
  });

  it("locks the first answer and ignores options that don't exist", () => {
    const s = startSession([quiz("1")]);
    expect(play(s, { type: "choose", option: 9 })).toEqual(s);
    expect(play(s, { type: "choose", option: 3 }, { type: "choose", option: 1 }).choice).toBe(3);
  });
});

describe("practice", () => {
  it("moves on without rating", () => {
    const s = play(startSession([basic("1"), basic("2")]), { type: "flip" }, { type: "next" });
    expect(currentCard(s)?.id).toBe("2");
    expect(Object.values(s.tally)).toEqual([0, 0, 0, 0]);
  });
});
