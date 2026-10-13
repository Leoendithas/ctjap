import { useEffect, useMemo, useState } from "react";

export type SpeechSupport = {
  supported: boolean;
  voices: SpeechSynthesisVoice[];
  japaneseVoices: SpeechSynthesisVoice[];
  voicesLoaded: boolean;
};

const hasSpeech = () =>
  typeof window !== "undefined" &&
  "speechSynthesis" in window &&
  "SpeechSynthesisUtterance" in window;

const isJapaneseVoice = (voice: SpeechSynthesisVoice) =>
  voice.lang.toLowerCase().startsWith("ja-jp") || voice.lang.toLowerCase() === "ja";

export function useSpeechVoices(): SpeechSupport {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voicesLoaded, setVoicesLoaded] = useState(false);

  useEffect(() => {
    if (!hasSpeech()) {
      setVoicesLoaded(true);
      return;
    }

    const loadVoices = () => {
      const nextVoices = window.speechSynthesis.getVoices();
      setVoices(nextVoices);
      setVoicesLoaded(true);
    };

    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    loadVoices();

    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  const japaneseVoices = useMemo(() => voices.filter(isJapaneseVoice), [voices]);

  return {
    supported: hasSpeech(),
    voices,
    japaneseVoices,
    voicesLoaded,
  };
}

export function pickJapaneseVoice(
  japaneseVoices: SpeechSynthesisVoice[],
  savedVoiceURI?: string,
) {
  return (
    japaneseVoices.find((voice) => voice.voiceURI === savedVoiceURI) ??
    japaneseVoices.find((voice) => /google/i.test(voice.name)) ??
    japaneseVoices.find((voice) => voice.default) ??
    japaneseVoices[0]
  );
}

export function speakJapanese(text: string, voice: SpeechSynthesisVoice, rate: number) {
  if (!hasSpeech()) {
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ja-JP";
  utterance.voice = voice;
  utterance.rate = rate;
  window.speechSynthesis.speak(utterance);
}
