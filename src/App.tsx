import { useEffect, useMemo, useState } from "react";
import PhraseBrowser from "./components/PhraseBrowser";
import SettingsPanel from "./components/SettingsPanel";
import VoiceBanner from "./components/VoiceBanner";
import phrasesData from "./data/phrases.json";
import { loadSettings, saveSettings, type Settings } from "./lib/storage";
import { pickJapaneseVoice, speakJapanese, useSpeechVoices } from "./lib/tts";
import type { Phrase } from "./types";

const phrases = phrasesData as Phrase[];
const categories = Array.from(new Set(phrases.map((phrase) => phrase.category)));

export default function App() {
  const [query, setQuery] = useState("");
  const [expandedCategories, setExpandedCategories] = useState(() => new Set(categories));
  const [expandedPhrases, setExpandedPhrases] = useState(() => new Set<string>());
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const { supported, japaneseVoices, voicesLoaded } = useSpeechVoices();

  const selectedVoice = useMemo(
    () => pickJapaneseVoice(japaneseVoices, settings.voiceURI),
    [japaneseVoices, settings.voiceURI],
  );

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!settings.voiceURI && selectedVoice) {
      setSettings((current) => ({ ...current, voiceURI: selectedVoice.voiceURI }));
    }
  }, [selectedVoice, settings.voiceURI]);

  const noJapaneseVoice = voicesLoaded && (!supported || japaneseVoices.length === 0);
  const showVoiceBanner = noJapaneseVoice && !settings.dismissedNoVoiceBanner;
  const canSpeak = Boolean(selectedVoice);

  const toggleCategory = (category: string) => {
    setExpandedCategories((current) => {
      const next = new Set(current);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const togglePhrase = (phraseId: string) => {
    setExpandedPhrases((current) => {
      const next = new Set(current);
      if (next.has(phraseId)) {
        next.delete(phraseId);
      } else {
        next.add(phraseId);
      }
      return next;
    });
  };

  const handleSettingsChange = (nextSettings: Settings) => {
    setSettings(nextSettings);
  };

  const handleSpeak = (phrase: Phrase) => {
    if (!selectedVoice) {
      return;
    }

    speakJapanese(phrase.ja, selectedVoice, settings.rate);
  };

  return (
    <main className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Everyday Japanese</p>
          <h1>Nichi Phrase</h1>
          <p className="intro">
            Open, scan, and hear the phrases you are most likely to say out loud.
          </p>
        </div>
        <div className="stats-pill" aria-label={`${phrases.length} phrases`}>
          <strong>{phrases.length}</strong>
          <span>phrases</span>
        </div>
      </header>

      {showVoiceBanner ? (
        <VoiceBanner
          onDismiss={() =>
            setSettings((current) => ({ ...current, dismissedNoVoiceBanner: true }))
          }
        />
      ) : null}

      <SettingsPanel
        japaneseVoices={japaneseVoices}
        selectedVoiceURI={selectedVoice?.voiceURI}
        settings={settings}
        onChange={handleSettingsChange}
      />

      <PhraseBrowser
        phrases={phrases}
        expandedCategories={expandedCategories}
        expandedPhrases={expandedPhrases}
        query={query}
        canSpeak={canSpeak}
        onToggleCategory={toggleCategory}
        onTogglePhrase={togglePhrase}
        onQueryChange={setQuery}
        onSpeak={handleSpeak}
      />
    </main>
  );
}
