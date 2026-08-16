import type { Phrase } from "../types";

export type DrillDirection = "comprehension" | "production";
export type Grade = "again" | "good" | "easy";

export type ProgressItem = {
  phraseId: string;
  direction: DrillDirection;
  box: number;
  dueAt: string;
  seenCount: number;
  lapses: number;
  lastReviewedAt: string;
};

export type SessionGrades = Record<Grade, number>;

export type SessionHistoryItem = {
  completedAt: string;
  grades: SessionGrades;
  practiced: boolean;
};

export type ProgressState = {
  version: 1;
  items: Record<string, ProgressItem>;
  sessionHistory: SessionHistoryItem[];
};

export type DrillCard = {
  phraseId: string;
  direction: DrillDirection;
  source: "due" | "new" | "practice";
};

export const PROGRESS_VERSION = 1;
export const SESSION_LIMIT = 20;
export const BOX_INTERVALS_DAYS = [1, 2, 4, 8, 16] as const;

export const EMPTY_GRADES: SessionGrades = {
  again: 0,
  good: 0,
  easy: 0,
};

export function cardKey(phraseId: string, direction: DrillDirection) {
  return `${phraseId}:${direction}`;
}

export function createEmptyProgress(): ProgressState {
  return {
    version: PROGRESS_VERSION,
    items: {},
    sessionHistory: [],
  };
}

export function sanitizeProgress(value: unknown, validPhraseIds: Set<string>): ProgressState {
  if (!value || typeof value !== "object") {
    return createEmptyProgress();
  }

  const input = value as Partial<ProgressState>;
  const items: Record<string, ProgressItem> = {};
  const rawItems = input.items && typeof input.items === "object" ? input.items : {};

  Object.values(rawItems).forEach((item) => {
    if (!isProgressItem(item) || !validPhraseIds.has(item.phraseId)) {
      return;
    }

    const key = cardKey(item.phraseId, item.direction);
    items[key] = {
      ...item,
      box: clampBox(item.box),
      seenCount: Math.max(0, Math.floor(item.seenCount)),
      lapses: Math.max(0, Math.floor(item.lapses)),
    };
  });

  const sessionHistory = Array.isArray(input.sessionHistory)
    ? input.sessionHistory.filter(isSessionHistoryItem).slice(-100)
    : [];

  return {
    version: PROGRESS_VERSION,
    items,
    sessionHistory,
  };
}

export function buildSession(
  phrases: Phrase[],
  progress: ProgressState,
  now: Date,
  practice = false,
  random = Math.random,
): DrillCard[] {
  if (practice) {
    return shuffle(
      phrases.map((phrase) => ({
        phraseId: phrase.id,
        direction: "comprehension" as const,
        source: "practice" as const,
      })),
      random,
    ).slice(0, SESSION_LIMIT);
  }

  const validPhraseIds = new Set(phrases.map((phrase) => phrase.id));
  const dueCards = Object.values(progress.items)
    .filter((item) => validPhraseIds.has(item.phraseId) && new Date(item.dueAt) <= now)
    .sort((left, right) => new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime())
    .map<DrillCard>((item) => ({
      phraseId: item.phraseId,
      direction: item.direction,
      source: "due",
    }));

  const newCards = phrases.flatMap<DrillCard>((phrase) => {
    const cards: DrillCard[] = [];
    const comprehension = progress.items[cardKey(phrase.id, "comprehension")];
    const production = progress.items[cardKey(phrase.id, "production")];

    if (!comprehension) {
      cards.push({
        phraseId: phrase.id,
        direction: "comprehension",
        source: "new",
      });
    } else if (comprehension.box >= 2 && !production) {
      cards.push({
        phraseId: phrase.id,
        direction: "production",
        source: "new",
      });
    }

    return cards;
  });

  return [...shuffle(dueCards, random), ...shuffle(newCards, random)].slice(0, SESSION_LIMIT);
}

export function gradeCard(
  progress: ProgressState,
  card: DrillCard,
  grade: Grade,
  now: Date,
): ProgressState {
  const key = cardKey(card.phraseId, card.direction);
  const current = progress.items[key];
  const previousBox = current?.box ?? 0;
  const nextBox = nextBoxForGrade(previousBox, grade);
  const dueAt = addDays(now, BOX_INTERVALS_DAYS[nextBox - 1]).toISOString();

  return {
    ...progress,
    items: {
      ...progress.items,
      [key]: {
        phraseId: card.phraseId,
        direction: card.direction,
        box: nextBox,
        dueAt,
        seenCount: (current?.seenCount ?? 0) + 1,
        lapses: (current?.lapses ?? 0) + (grade === "again" ? 1 : 0),
        lastReviewedAt: now.toISOString(),
      },
    },
  };
}

export function appendSessionHistory(
  progress: ProgressState,
  grades: SessionGrades,
  now: Date,
  practiced: boolean,
): ProgressState {
  return {
    ...progress,
    sessionHistory: [
      ...progress.sessionHistory,
      {
        completedAt: now.toISOString(),
        grades,
        practiced,
      },
    ].slice(-100),
  };
}

export function summarizeProgress(phrases: Phrase[], progress: ProgressState, now: Date) {
  const validIds = new Set(phrases.map((phrase) => phrase.id));
  const items = Object.values(progress.items).filter((item) => validIds.has(item.phraseId));
  const boxCounts = [1, 2, 3, 4, 5].map(
    (box) => items.filter((item) => item.box === box).length,
  );

  return {
    studiedItems: items.length,
    dueItems: items.filter((item) => new Date(item.dueAt) <= now).length,
    boxCounts,
    completedSessions: progress.sessionHistory.length,
  };
}

function nextBoxForGrade(previousBox: number, grade: Grade) {
  if (grade === "again") {
    return 1;
  }

  const increment = grade === "easy" ? 2 : 1;
  return clampBox(previousBox + increment);
}

function addDays(date: Date, days: number) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
}

function clampBox(box: number) {
  return Math.min(5, Math.max(1, Math.floor(box)));
}

function shuffle<T>(items: T[], random: () => number) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

function isProgressItem(value: unknown): value is ProgressItem {
  if (!value || typeof value !== "object") {
    return false;
  }

  const item = value as ProgressItem;
  return (
    typeof item.phraseId === "string" &&
    (item.direction === "comprehension" || item.direction === "production") &&
    typeof item.box === "number" &&
    typeof item.dueAt === "string" &&
    typeof item.seenCount === "number" &&
    typeof item.lapses === "number" &&
    typeof item.lastReviewedAt === "string" &&
    !Number.isNaN(Date.parse(item.dueAt)) &&
    !Number.isNaN(Date.parse(item.lastReviewedAt))
  );
}

function isSessionHistoryItem(value: unknown): value is SessionHistoryItem {
  if (!value || typeof value !== "object") {
    return false;
  }

  const item = value as SessionHistoryItem;
  return (
    typeof item.completedAt === "string" &&
    !Number.isNaN(Date.parse(item.completedAt)) &&
    typeof item.practiced === "boolean" &&
    isGrades(item.grades)
  );
}

function isGrades(value: unknown): value is SessionGrades {
  if (!value || typeof value !== "object") {
    return false;
  }

  const grades = value as SessionGrades;
  return (
    typeof grades.again === "number" &&
    typeof grades.good === "number" &&
    typeof grades.easy === "number"
  );
}
