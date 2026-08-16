import type { Phrase } from "../types";
import { createEmptyProgress, sanitizeProgress, type ProgressState } from "./scheduler";

export type Settings = {
  voiceURI?: string;
  rate: number;
  dismissedNoVoiceBanner?: boolean;
  playAudioOnReveal: boolean;
};

export const SETTINGS_KEY = "nichiPhrase.v1.settings";
export const PROGRESS_KEY = "jpt.v1.progress";
export const DEFAULT_SETTINGS: Settings = {
  rate: 0.85,
  dismissedNoVoiceBanner: false,
  playAudioOnReveal: true,
};

const clampRate = (rate: unknown) => {
  if (typeof rate !== "number" || Number.isNaN(rate)) {
    return DEFAULT_SETTINGS.rate;
  }

  return Math.min(1, Math.max(0.5, rate));
};

export function loadSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return DEFAULT_SETTINGS;
    }

    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      voiceURI: typeof parsed.voiceURI === "string" ? parsed.voiceURI : undefined,
      rate: clampRate(parsed.rate),
      dismissedNoVoiceBanner: Boolean(parsed.dismissedNoVoiceBanner),
      playAudioOnReveal:
        typeof parsed.playAudioOnReveal === "boolean"
          ? parsed.playAudioOnReveal
          : DEFAULT_SETTINGS.playAudioOnReveal,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings) {
  window.localStorage.setItem(
    SETTINGS_KEY,
    JSON.stringify({
      ...settings,
      rate: clampRate(settings.rate),
    }),
  );
}

export function loadProgress(phrases: Phrase[]): ProgressState {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    const validPhraseIds = new Set(phrases.map((phrase) => phrase.id));

    if (!raw) {
      return createEmptyProgress();
    }

    return sanitizeProgress(JSON.parse(raw), validPhraseIds);
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(progress: ProgressState) {
  window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

export function parseProgressImport(raw: string, phrases: Phrase[]) {
  const validPhraseIds = new Set(phrases.map((phrase) => phrase.id));
  return sanitizeProgress(JSON.parse(raw), validPhraseIds);
}

export function clearProgress() {
  window.localStorage.removeItem(PROGRESS_KEY);
}
