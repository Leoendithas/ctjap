import { useEffect, useMemo, useState } from "react";
import DrillView from "./components/DrillView";
import PhraseBrowser from "./components/PhraseBrowser";
import ProgressView from "./components/ProgressView";
import SettingsPanel from "./components/SettingsPanel";
import VoiceBanner from "./components/VoiceBanner";
import phrasesData from "./data/phrases.json";
import {
  clearProgress,
  loadProgress,
  parseProgressImport,
  saveProgress,
  loadSettings,
  saveSettings,
  type Settings,
} from "./lib/storage";
import {
  appendSessionHistory,
  createEmptyProgress,
  gradeCard,
  type DrillCard,
  type Grade,
  type SessionGrades,
} from "./lib/scheduler";
import { pickJapaneseVoice, speakJapanese, useSpeechVoices } from "./lib/tts";
import type { Phrase } from "./types";

const phrases = phrasesData as Phrase[];
const categories = Array.from(new Set(phrases.map((phrase) => phrase.category)));
type Tab = "browse" | "drill" | "progress" | "settings";

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>("browse");
  const [query, setQuery] = useState("");
  const [expandedCategories, setExpandedCategories] = useState(() => new Set(categories));
  const [expandedPhrases, setExpandedPhrases] = useState(() => new Set<string>());
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [progress, setProgress] = useState(() => loadProgress(phrases));
  const { supported, japaneseVoices, voicesLoaded } = useSpeechVoices();

  const selectedVoice = useMemo(
    () => pickJapaneseVoice(japaneseVoices, settings.voiceURI),
    [japaneseVoices, settings.voiceURI],
  );

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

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

  const handleGrade = (card: DrillCard, grade: Grade) => {
    setProgress((current) => gradeCard(current, card, grade, new Date()));
  };

  const handleFinishSession = (grades: SessionGrades, practiced: boolean) => {
    setProgress((current) => appendSessionHistory(current, grades, new Date(), practiced));
  };

  const exportProgress = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `nichi-phrase-progress-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importProgress = async (file: File) => {
    try {
      const imported = parseProgressImport(await file.text(), phrases);
      setProgress(imported);
    } catch {
      window.alert("That progress file could not be imported.");
    }
  };

  const resetProgress = () => {
    if (!window.confirm("Reset all drill progress on this device?")) {
      return;
    }

    clearProgress();
    setProgress(createEmptyProgress());
  };

  const renderActiveTab = () => {
    if (activeTab === "drill") {
      return (
        <DrillView
          phrases={phrases}
          progress={progress}
          canSpeak={canSpeak}
          playAudioOnReveal={settings.playAudioOnReveal}
          onSpeak={handleSpeak}
          onGrade={handleGrade}
          onFinishSession={handleFinishSession}
        />
      );
    }

    if (activeTab === "progress") {
      return <ProgressView phrases={phrases} progress={progress} />;
    }

    if (activeTab === "settings") {
      return (
        <SettingsPanel
          japaneseVoices={japaneseVoices}
          selectedVoiceURI={selectedVoice?.voiceURI}
          settings={settings}
          progress={progress}
          onChange={handleSettingsChange}
          onExportProgress={exportProgress}
          onImportProgress={importProgress}
          onResetProgress={resetProgress}
        />
      );
    }

    return (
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
    );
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

      <nav className="tab-bar" aria-label="App sections">
        {(["browse", "drill", "progress", "settings"] as Tab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            className={activeTab === tab ? "active" : ""}
            onClick={() => setActiveTab(tab)}
          >
            {tab[0].toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </nav>

      {showVoiceBanner ? (
        <VoiceBanner
          onDismiss={() =>
            setSettings((current) => ({ ...current, dismissedNoVoiceBanner: true }))
          }
        />
      ) : null}

      {renderActiveTab()}
    </main>
  );
}
