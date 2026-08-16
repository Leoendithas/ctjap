import type { Settings } from "../lib/storage";

type SettingsPanelProps = {
  japaneseVoices: SpeechSynthesisVoice[];
  selectedVoiceURI?: string;
  settings: Settings;
  onChange: (settings: Settings) => void;
};

export default function SettingsPanel({
  japaneseVoices,
  selectedVoiceURI,
  settings,
  onChange,
}: SettingsPanelProps) {
  return (
    <section className="settings-panel" aria-label="Speech settings">
      <div>
        <h2>Speech settings</h2>
        <p>Japanese voice and repeat speed stay on this device.</p>
      </div>

      <label className="field">
        <span>Voice</span>
        <select
          value={selectedVoiceURI ?? ""}
          disabled={japaneseVoices.length === 0}
          onChange={(event) => onChange({ ...settings, voiceURI: event.target.value })}
        >
          {japaneseVoices.length === 0 ? (
            <option value="">No Japanese voice found</option>
          ) : (
            japaneseVoices.map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name} ({voice.lang})
              </option>
            ))
          )}
        </select>
      </label>

      <label className="field">
        <span>Rate {settings.rate.toFixed(2)}x</span>
        <input
          type="range"
          min="0.5"
          max="1"
          step="0.05"
          value={settings.rate}
          onChange={(event) =>
            onChange({ ...settings, rate: Number.parseFloat(event.target.value) })
          }
        />
      </label>
    </section>
  );
}
