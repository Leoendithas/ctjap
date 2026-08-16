type VoiceBannerProps = {
  onDismiss: () => void;
};

export default function VoiceBanner({ onDismiss }: VoiceBannerProps) {
  return (
    <aside className="voice-banner" role="status">
      <div>
        <strong>No Japanese voice is available yet.</strong>
        <p>
          On iPhone, add one in Settings, Accessibility, Spoken Content, Voices.
          On Android or Chrome, install a Japanese TTS voice, then reopen the app.
        </p>
      </div>
      <button type="button" onClick={onDismiss} aria-label="Dismiss voice help">
        ×
      </button>
    </aside>
  );
}
