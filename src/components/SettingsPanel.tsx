import type { Settings } from "../lib/storage";
import type { ProgressState } from "../lib/scheduler";

type SettingsPanelProps = {
  japaneseVoices: SpeechSynthesisVoice[];
  selectedVoiceURI?: string;
  settings: Settings;
  progress: ProgressState;
  onChange: (settings: Settings) => void;
  onExportProgress: () => void;
  onImportProgress: (file: File) => void;
  onResetProgress: () => void;
};

export default function SettingsPanel({
  japaneseVoices,
  selectedVoiceURI,
  settings,
  progress,
  onChange,
  onExportProgress,
  onImportProgress,
  onResetProgress,
}: SettingsPanelProps) {
  return (
    <section className="settings-page" aria-label="Settings">
      <div className="settings-panel">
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

        <label className="check-field">
          <input
            type="checkbox"
            checked={settings.playAudioOnReveal}
            onChange={(event) =>
              onChange({ ...settings, playAudioOnReveal: event.target.checked })
            }
          />
          <span>Play audio on reveal</span>
        </label>
      </div>

      <div className="settings-panel">
        <div>
          <h2>Progress backup</h2>
          <p>{Object.keys(progress.items).length} scheduled items are stored on this device.</p>
        </div>

        <div className="backup-actions">
          <button type="button" onClick={onExportProgress}>Export progress</button>
          <label className="import-button">
            Import progress
            <input
              type="file"
              accept="application/json,.json"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  onImportProgress(file);
                  event.target.value = "";
                }
              }}
            />
          </label>
          <button className="danger-action" type="button" onClick={onResetProgress}>
            Reset progress
          </button>
        </div>
      </div>
    </section>
  );
}
