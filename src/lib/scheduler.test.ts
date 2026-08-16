import { describe, expect, it } from "vitest";
import type { Phrase } from "../types";
import {
  buildSession,
  cardKey,
  createEmptyProgress,
  gradeCard,
  sanitizeProgress,
  SESSION_LIMIT,
  type ProgressState,
} from "./scheduler";

const phrase = (id: string): Phrase => ({
  id,
  category: "Test",
  en: `English ${id}`,
  ja: `日本語${id}`,
  kana: `にほんご${id}`,
  romaji: `romaji ${id}`,
  register: "polite",
});

const categorizedPhrase = (id: string, category: string): Phrase => ({
  ...phrase(id),
  category,
});

const now = new Date("2026-08-16T00:00:00.000Z");

describe("scheduler", () => {
  it("starts new phrases as comprehension cards", () => {
    const cards = buildSession([phrase("p1")], createEmptyProgress(), now);

    expect(cards).toEqual([
      {
        phraseId: "p1",
        direction: "comprehension",
        source: "new",
      },
    ]);
  });

  it("gates production until comprehension reaches box 2", () => {
    const phrases = [phrase("p1")];
    let progress = createEmptyProgress();
    progress = gradeCard(progress, buildSession(phrases, progress, now)[0], "good", now);

    expect(buildSession(phrases, progress, now)).toHaveLength(0);

    progress = gradeCard(
      progress,
      {
        phraseId: "p1",
        direction: "comprehension",
        source: "due",
      },
      "good",
      now,
    );

    expect(buildSession(phrases, progress, now)[0]).toMatchObject({
      phraseId: "p1",
      direction: "production",
      source: "new",
    });
  });

  it("applies Again, Good, and Easy box changes", () => {
    const phrases = [phrase("p1")];
    let progress = createEmptyProgress();
    const card = buildSession(phrases, progress, now)[0];

    progress = gradeCard(progress, card, "easy", now);
    expect(progress.items[cardKey("p1", "comprehension")].box).toBe(2);

    progress = gradeCard(progress, card, "good", now);
    expect(progress.items[cardKey("p1", "comprehension")].box).toBe(3);

    progress = gradeCard(progress, card, "again", now);
    expect(progress.items[cardKey("p1", "comprehension")].box).toBe(1);
    expect(progress.items[cardKey("p1", "comprehension")].lapses).toBe(1);
  });

  it("orders due cards before new cards", () => {
    const phrases = [phrase("due"), phrase("new")];
    const progress = createEmptyProgress();
    progress.items[cardKey("due", "comprehension")] = {
      phraseId: "due",
      direction: "comprehension",
      box: 1,
      dueAt: "2026-08-15T00:00:00.000Z",
      seenCount: 1,
      lapses: 0,
      lastReviewedAt: "2026-08-14T00:00:00.000Z",
    };

    const cards = buildSession(phrases, progress, now);

    expect(cards[0]).toMatchObject({ phraseId: "due", source: "due" });
    expect(cards[1]).toMatchObject({ phraseId: "new", source: "new" });
  });

  it("caps sessions at 20 cards", () => {
    const phrases = Array.from({ length: 30 }, (_, index) => phrase(`p${index}`));

    expect(buildSession(phrases, createEmptyProgress(), now)).toHaveLength(SESSION_LIMIT);
  });

  it("randomizes new and practice sessions instead of preserving phrase order", () => {
    const phrases = [phrase("p1"), phrase("p2"), phrase("p3")];
    const random = () => 0;

    expect(buildSession(phrases, createEmptyProgress(), now, false, random).map((card) => card.phraseId))
      .toEqual(["p2", "p3", "p1"]);
    expect(buildSession(phrases, createEmptyProgress(), now, true, random).map((card) => card.phraseId))
      .toEqual(["p2", "p3", "p1"]);
  });

  it("builds sessions from the provided category-filtered phrase pool", () => {
    const phrases = [
      categorizedPhrase("food-1", "Food"),
      categorizedPhrase("travel-1", "Travel"),
    ];
    const foodOnly = phrases.filter((item) => item.category === "Food");

    expect(buildSession(foodOnly, createEmptyProgress(), now).map((card) => card.phraseId)).toEqual([
      "food-1",
    ]);
  });

  it("ignores unknown phrase ids when loading progress", () => {
    const raw: ProgressState = createEmptyProgress();
    raw.items[cardKey("missing", "comprehension")] = {
      phraseId: "missing",
      direction: "comprehension",
      box: 1,
      dueAt: "2026-08-15T00:00:00.000Z",
      seenCount: 1,
      lapses: 0,
      lastReviewedAt: "2026-08-14T00:00:00.000Z",
    };

    expect(sanitizeProgress(raw, new Set(["known"])).items).toEqual({});
  });
});
