import { useMemo, useState } from "react";
import {
  EMPTY_GRADES,
  buildSession,
  type DrillCard,
  type Grade,
  type ProgressState,
  type SessionGrades,
} from "../lib/scheduler";
import type { Phrase } from "../types";

type DrillViewProps = {
  phrases: Phrase[];
  progress: ProgressState;
  canSpeak: boolean;
  playAudioOnReveal: boolean;
  onSpeak: (phrase: Phrase) => void;
  onGrade: (card: DrillCard, grade: Grade) => void;
  onFinishSession: (grades: SessionGrades, practiced: boolean) => void;
};

type SessionMode = "scheduled" | "practice";

export default function DrillView({
  phrases,
  progress,
  canSpeak,
  playAudioOnReveal,
  onSpeak,
  onGrade,
  onFinishSession,
}: DrillViewProps) {
  const categories = useMemo(
    () => Array.from(new Set(phrases.map((phrase) => phrase.category))),
    [phrases],
  );
  const [selectedCategories, setSelectedCategories] = useState(() => new Set(categories));
  const [mode, setMode] = useState<SessionMode>("scheduled");
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [playedPrompt, setPlayedPrompt] = useState(false);
  const [grades, setGrades] = useState<SessionGrades>(EMPTY_GRADES);
  const [finished, setFinished] = useState(false);
  const getPhrasesForCategories = (categorySet: Set<string>) =>
    phrases.filter((phrase) => categorySet.has(phrase.category));

  const [cards, setCards] = useState(() => buildSession(phrases, progress, new Date()));

  const phraseById = useMemo(
    () => new Map(phrases.map((phrase) => [phrase.id, phrase])),
    [phrases],
  );
  const card = cards[position];
  const phrase = card ? phraseById.get(card.phraseId) : undefined;

  const resetSession = (nextMode: SessionMode) => {
    setMode(nextMode);
    setCards(
      buildSession(
        getPhrasesForCategories(selectedCategories),
        progress,
        new Date(),
        nextMode === "practice",
      ),
    );
    setPosition(0);
    setRevealed(false);
    setPlayedPrompt(false);
    setGrades(EMPTY_GRADES);
    setFinished(false);
  };

  const resetSessionForCategories = (nextCategories: Set<string>) => {
    setCards(buildSession(getPhrasesForCategories(nextCategories), progress, new Date(), false));
    setMode("scheduled");
    setPosition(0);
    setRevealed(false);
    setPlayedPrompt(false);
    setGrades(EMPTY_GRADES);
    setFinished(false);
  };

  const toggleCategory = (category: string) => {
    const next = new Set(selectedCategories);
    if (next.has(category)) {
      next.delete(category);
    } else {
      next.add(category);
    }
    setSelectedCategories(next);
    resetSessionForCategories(next);
  };

  const selectAllCategories = () => {
    const next = new Set(categories);
    setSelectedCategories(next);
    resetSessionForCategories(next);
  };

  const clearCategories = () => {
    const next = new Set<string>();
    setSelectedCategories(next);
    resetSessionForCategories(next);
  };

  const reveal = () => {
    if (!phrase) {
      return;
    }

    setRevealed(true);
    if (playAudioOnReveal && canSpeak) {
      onSpeak(phrase);
    }
  };

  const grade = (gradeValue: Grade) => {
    if (!card) {
      return;
    }

    const nextGrades = {
      ...grades,
      [gradeValue]: grades[gradeValue] + 1,
    };
    setGrades(nextGrades);

    if (card.source !== "practice") {
      onGrade(card, gradeValue);
    }

    if (position >= cards.length - 1) {
      setFinished(true);
      onFinishSession(nextGrades, card.source === "practice");
      return;
    }

    setPosition((current) => current + 1);
    setRevealed(false);
    setPlayedPrompt(false);
  };

  const categoryLabel =
    selectedCategories.size === categories.length
      ? "All categories"
      : selectedCategories.size === 0
        ? "No categories"
        : `${selectedCategories.size} categories`;
  const categoryFilter = (
    <details className="category-dropdown">
      <summary>
        <span>Practice set</span>
        <strong>{categoryLabel}</strong>
      </summary>
      <div className="category-menu" aria-label="Choose drill categories">
        <div className="category-menu-actions">
          <button type="button" onClick={selectAllCategories}>
            Select all
          </button>
          <button type="button" onClick={clearCategories}>
            Clear
          </button>
        </div>
        <div className="category-options">
          {categories.map((category) => (
            <label key={category}>
              <input
                type="checkbox"
                checked={selectedCategories.has(category)}
                onChange={() => toggleCategory(category)}
              />
              <span>{category}</span>
            </label>
          ))}
        </div>
      </div>
    </details>
  );

  if (finished) {
    return (
      <section className="drill-panel" aria-label="Session complete">
        {categoryFilter}
        <p className="eyebrow">Session complete</p>
        <h2>{mode === "practice" ? "Practice wrapped" : "Nice session"}</h2>
        <div className="grade-summary">
          <span>Again {grades.again}</span>
          <span>Good {grades.good}</span>
          <span>Easy {grades.easy}</span>
        </div>
        <button className="primary-action" type="button" onClick={() => resetSession("scheduled")}>
          Start next session
        </button>
      </section>
    );
  }

  if (!card || !phrase) {
    return (
      <section className="drill-panel" aria-label="No due cards">
        {categoryFilter}
        <p className="eyebrow">Drill</p>
        <h2>Nothing scheduled right now</h2>
        <p className="muted-copy">
          Your due queue is clear. You can still run a free practice round without changing
          your boxes or due dates.
        </p>
        <button className="primary-action" type="button" onClick={() => resetSession("practice")}>
          Start free practice
        </button>
      </section>
    );
  }

  const isComprehension = card.direction === "comprehension";

  return (
    <section className="drill-panel" aria-label="Flashcard drill">
      {categoryFilter}

      <div className="drill-topline">
        <span>{position + 1} / {cards.length}</span>
        <span>{card.source === "practice" ? "Free practice" : card.source}</span>
      </div>

      <div className="flashcard">
        <p className="direction-label">
          {isComprehension ? "Audio to English" : "English to Japanese"}
        </p>

        {isComprehension ? (
          <div className="prompt-stack">
            <button
              className="primary-action"
              type="button"
              onClick={() => {
                onSpeak(phrase);
                setPlayedPrompt(true);
              }}
              disabled={!canSpeak}
            >
              Play
            </button>
            <p className="muted-copy">
              Listen first, recall the English meaning, then reveal.
            </p>
          </div>
        ) : (
          <h2>{phrase.en}</h2>
        )}

        {revealed ? (
          <div className="answer-block">
            <span className="answer-romaji">{phrase.romaji}</span>
            <span className="answer-japanese">{phrase.ja}</span>
            {isComprehension ? <span className="answer-english">{phrase.en}</span> : null}
          </div>
        ) : (
          <button
            className="secondary-action"
            type="button"
            onClick={reveal}
            disabled={isComprehension && !playedPrompt}
          >
            Reveal
          </button>
        )}
      </div>

      {revealed ? (
        <div className="grade-buttons" aria-label="Grade card">
          <button type="button" onClick={() => grade("again")}>Again</button>
          <button type="button" onClick={() => grade("good")}>Good</button>
          <button type="button" onClick={() => grade("easy")}>Easy</button>
        </div>
      ) : null}
    </section>
  );
}
