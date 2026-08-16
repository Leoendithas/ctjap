export type Settings = {
  voiceURI?: string;
  rate: number;
  dismissedNoVoiceBanner?: boolean;
};

export const SETTINGS_KEY = "nichiPhrase.v1.settings";
export const DEFAULT_SETTINGS: Settings = {
  rate: 0.85,
  dismissedNoVoiceBanner: false,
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
