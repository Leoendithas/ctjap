# Spec: Daily Japanese Phrase Trainer (working title)

**Version:** v1 spec, drafted 16 Aug 2026
**Status:** Ready to hand to an AI coding agent

---

## 1. Problem Statement

I want to learn conversational Japanese starting from zero, but existing apps either gamify around vocabulary I will never say out loud (Duolingo) or dump grammar on me before I can greet anyone. What I actually want is the set of English sentences I already say every day, mapped to their Japanese equivalents, with audio I can hear and imitate on demand.

The cost of not solving it: I keep "learning Japanese" as an intention rather than a daily 5 minute habit, because nothing I own is frictionless enough to open.

## 2. Goals

1. I can open the app on my phone and run a 5 minute session without setup or login.
2. I can hear correct Japanese audio for every phrase in the deck, on demand and repeatably.
3. I can move a phrase from "never seen" to "recall from English prompt" through drilling, and the app tracks which phrases are weak.
4. Content is mine: the phrase set is a plain data file I can edit, extend, or regenerate.
5. Deployable and self-hosted by me, no vendor lock-in, no running cost.

## 3. Non-Goals (v1)

| Non-goal | Why |
|---|---|
| Pronunciation scoring of my speech | Needs a paid speech assessment API (Azure, Speechace). Real value, but it triples the build. Deferred to v2. |
| Grammar lessons or conjugation drills | Different product. Phrase fluency first. |
| Kanji or kana writing practice | I am romaji-first today. The data model supports kana so this stays open. |
| User accounts, sync, multi-device | Single user, one device, localStorage is enough. |
| Free-form conversation with an AI tutor | Tempting given what I do for a living, but it is a separate build and would delay v1. Parked. |
| Spaced repetition with a full SM-2 algorithm | Overkill for a 40 phrase deck. Leitner boxes are sufficient and debuggable. |

## 4. Users

One: me. Total beginner, romaji reader, technically literate, learning on a phone in short bursts.

## 5. User Stories

**Browse and listen**
- As a beginner, I want to scan phrases grouped by everyday situation so that I can find "how do I greet someone in the morning" without searching.
- As a beginner, I want to tap any phrase and hear it spoken so that I learn the sound before the spelling.
- As a beginner, I want to slow the playback down so that I can catch individual syllables.

**Drill**
- As a beginner, I want to be shown the English and try to recall the Japanese, then reveal and self-grade, so that I build active recall rather than recognition.
- As a beginner, I want the app to resurface phrases I got wrong more often so that my weak items get the reps.

**Test**
- As a beginner, I want a short quiz that mixes formats (English to Japanese, audio to English) so that I can check whether I actually know a phrase or just recognise it.

**Progress**
- As a beginner, I want to see how many phrases are in each mastery level so that I can tell whether I am moving.

**Edge cases**
- As a user on a device with no Japanese TTS voice installed, I want a clear message explaining why audio is silent and what to do, rather than a button that does nothing.
- As a returning user, I want my progress to survive a browser refresh.

## 6. Requirements

### Layer 1 (ship first): browse and listen

This layer alone is a usable product. If nothing else ever gets built, I can still open it and hear every phrase. Build it, deploy it, use it for a week, then decide on Layer 2.

**Terminology note for whoever builds this:** *romaji* is Japanese in Latin letters (ohayou gozaimasu) and it is the reading line for the user. *Furigana* is small kana printed above kanji and is not in scope. Do not confuse the two in the UI or in variable names.

**R1. Phrase data as a standalone file**
Phrases live in `src/data/phrases.json`, not hardcoded in components.

Schema per phrase:
```json
{
  "id": "greet-001",
  "category": "Greetings",
  "en": "Good morning",
  "ja": "おはようございます",
  "kana": "おはようございます",
  "romaji": "ohayou gozaimasu",
  "register": "polite",
  "note": "Drop the gozaimasu with close friends."
}
```
Acceptance:
- [ ] App reads all phrases from the JSON file at load
- [ ] Adding a phrase to the JSON makes it appear in the app with no other code change
- [ ] Every phrase has non-empty `en`, `ja`, `romaji`, `category`

**R2. Browse view**
Phrases listed, grouped by category, collapsible sections. Each row shows English (primary), romaji (secondary), Japanese script (tertiary, smaller), and a speak button.

Acceptance:
- [ ] Categories can be expanded and collapsed
- [ ] A text filter matches against `en` and `romaji`
- [ ] Tapping a row expands it to show the note, if present
- [ ] Layout is usable one-handed on a 390px wide screen

**R3. Text to speech**
Uses the browser Web Speech API (`speechSynthesis`), speaking the `ja` field, never the romaji.

Technical note that matters: romaji fed to a Japanese voice produces garbage, and romaji fed to an English voice produces an English accent. The `ja` field is the TTS input, always. This is why the data model carries Japanese script even though I read romaji.

Acceptance:
- [ ] Voice selection prefers `ja-JP`, chosen from `speechSynthesis.getVoices()`
- [ ] Voice list is loaded via the `voiceschanged` event, not read synchronously on mount (Chrome returns an empty array on first call)
- [ ] A settings control lets me pick among available `ja-JP` voices and set rate (0.5x to 1.0x, default 0.85x)
- [ ] If no `ja-JP` voice exists, every speak button is disabled and a one-time banner explains the platform fix (iOS: Settings, Accessibility, Spoken Content, Voices; Android and Chrome: install a Japanese TTS voice)
- [ ] Tapping speak while audio is playing cancels the current utterance and starts the new one
- [ ] Every call to `speechSynthesis.speak()` originates from a direct user tap. iOS Safari silently refuses speech that is not triggered by a user gesture, so no timer, effect, or auto-advance may call it. Verify on a real iPhone, not the simulator or desktop Safari.

**R7. Seed content** (Layer 1)
The starter deck of roughly 40 phrases in Appendix A ships in `phrases.json`.

**R8. Settings persistence** (Layer 1)
Chosen voice and speech rate persist in localStorage. Nothing else needs storing until Layer 2.

---

### Layer 2: flashcard drill

Only start this once Layer 1 has been in daily use long enough to know the phrase set is right. Drilling the wrong 40 phrases is wasted effort.

**R4. Flashcard drill**
Each phrase is drilled in two directions, tracked as separate scheduling items:

- **Comprehension:** audio plays, I recall the English meaning
- **Production:** English shown, I recall the Japanese

A new phrase enters in the comprehension direction. Its production item becomes eligible once the comprehension item reaches box 2. Production is the harder skill and failing it repeatedly in week one is what makes beginners quit, so comprehension leads.

In both directions I tap to reveal, see romaji first with the Japanese script beneath it, hear the audio, then self-grade as Again / Good / Easy.

Scheduling: Leitner, 5 boxes.
- Again sends the card to box 1
- Good promotes one box
- Easy promotes two boxes
- Box review intervals in days: 1, 2, 4, 8, 16
- A session draws due cards first, then new cards, capped at 20 cards per session

Acceptance:
- [ ] Card reveals only on explicit tap, never on a timer
- [ ] Audio plays on the reveal tap itself, so the gesture requirement in R3 is satisfied, with a setting to turn that off
- [ ] Comprehension items play audio before reveal; this playback is also tap-triggered ("Play" then "Reveal")
- [ ] The two directions of one phrase have independent boxes and due dates
- [ ] A production item never appears before its comprehension item has reached box 2
- [ ] The reveal shows romaji as the prominent line, Japanese script secondary
- [ ] Grading writes box and next-due date to localStorage immediately
- [ ] Session end screen shows counts by grade
- [ ] With zero due cards, the app says so and offers a free practice session that does not affect scheduling

---

### Layer 3: quiz

**R5. Quiz mode**
10 questions per round, drawn from phrases at box 2 or above, mixing two formats:
- English prompt, choose the correct romaji from 4 options
- Audio prompt, choose the correct English from 4 options

Acceptance:
- [ ] Distractors are drawn from the same category where possible, so the quiz is not trivially easy
- [ ] Wrong answers show the correct one and play the audio before advancing
- [ ] Final score screen lists the missed phrases with a link into the drill
- [ ] A wrong quiz answer demotes that phrase one Leitner box

**R6. Progress persistence** (needed from Layer 2 onward)
All state in `localStorage` under a single versioned key, for example `jpt.v1.progress`.

Acceptance:
- [ ] Progress survives refresh and browser restart
- [ ] Unknown phrase ids in storage are ignored rather than crashing (so I can delete phrases from the JSON safely)
- [ ] A Reset progress button exists in settings, with a confirm step
- [ ] Settings has Export progress (downloads a JSON file) and Import progress (restores from one). This ships with Layer 2, not later: localStorage is one accidental "clear browsing data" away from erasing weeks of scheduling state, and there is no server copy.

---

### Layer 4: recording and self-comparison

Record my own voice with `MediaRecorder` and play it back immediately after the reference audio. This is a cheap 80 percent of the "speak and compare" goal with no API and no cost. Keep the capture logic in its own module so a scoring provider can slot in behind it later.

### Smaller additions, slot in wherever they fit

- Toggle to show kana instead of or above romaji, so I can start weaning off romaji
- Daily streak counter
- PWA manifest and icons so it installs to the home screen

### Later (design for, do not build)

- Real pronunciation scoring via a speech assessment API. Keep the audio capture layer from P1 separate from the UI so a scoring provider can slot in behind it.
- Phrase generation via the Claude API, writing back into the same JSON schema. The schema is already the contract, so keep it stable.
- Multiple decks or a deck picker. Keep `category` as data rather than a hardcoded enum so this stays easy.

## 7. Technical Design

| Layer | Choice | Rationale |
|---|---|---|
| Framework | React + Vite + TypeScript | Fast, static output, AI coding agents handle it well |
| Styling | Tailwind | Speed |
| State | React state plus a small localStorage hook | No Redux needed at this size |
| Audio | Web Speech API `speechSynthesis` | Free, offline, no key |
| Data | Static JSON, bundled | No backend, no fetch failures |
| Hosting | Vercel, static build, decided | Free tier, git push to deploy, my repo |
| PWA | Add a manifest and icons so it installs to the home screen | Removes the "open the browser first" friction that kills the habit |

Suggested structure:
```
src/
  data/phrases.json
  lib/tts.ts          // voice selection, speak, cancel, rate
  lib/scheduler.ts    // Leitner logic, pure functions, unit testable
  lib/storage.ts      // versioned localStorage read and write
  components/         // BrowseView, DrillView, QuizView, ProgressView, Settings
  App.tsx             // bottom tab navigation
```

Keep `scheduler.ts` pure and free of React so the logic can be tested without the UI.

## 8. Success Metrics

Personal project, so these are habit metrics rather than product metrics.

**Leading (check at 2 weeks)**
- Sessions completed: target 10 of 14 days
- Phrases reaching box 3 or above: target 20 of 40
- Time from app open to first card: under 5 seconds

**Lagging (check at 8 weeks)**
- I can produce 30 or more phrases from an English prompt without reveal
- I still open it in week 8 without prompting myself. If not, the diagnosis is content or friction, and the fix is a bigger deck or the P1 recording feature, not more features.

## 9. Open Questions

1. **Blocking, me:** app name, and do I want it installable as a PWA in v1 or v1.1?
2. **Blocking, me:** which iOS or Android device is the primary target? Japanese voice quality differs sharply, and testing on the real target device should happen before building the drill UI.
3. **Non-blocking:** should polite and casual registers appear as separate phrases, or as one phrase with a toggle? Recommend separate phrases in v1, simpler data, and register is already a field.
4. **Non-blocking:** should the quiz use romaji options or Japanese script options? Romaji for now, revisit when the kana toggle lands.

## 10. Phasing

Each layer is independently shippable and independently useful. Deploy each one to Vercel and live with it before starting the next.

| Layer | Contents | Rough effort | Gate before moving on |
|---|---|---|---|
| 1 | R1, R2, R3, R7, R8. Browse, filter, tap to hear. | One focused build session | Used it most days for a week, and the phrase set feels right. Edit `phrases.json` freely during this week: it is the cheapest time to change content. |
| 2 | R4, R6. Flashcards in both directions, Leitner scheduling, export and import. | One session, mostly `scheduler.ts` | 20 or more phrases sitting at box 3 or above, meaning drilling is actually working |
| 3 | R5. Quiz with mixed formats. | Half a session | Quiz scores are consistently high, meaning I need harder input rather than more testing |
| 4 | Recording and self-comparison. | One session plus device testing | n/a |

Rule for scope: anything added to a layer must remove something else from that layer.

The failure mode to avoid is building all four layers before using any of them, then discovering the phrase set was wrong or the voice sounds bad. Layer 1 tests both of those cheaply.

---

## Appendix A: Starter Phrase Set (38 phrases)

Romaji uses long vowels written out (ou, uu) to match how the kana is spelled.

### Greetings
| English | Japanese | Romaji |
|---|---|---|
| Good morning | おはようございます | ohayou gozaimasu |
| Hello / Good afternoon | こんにちは | konnichiwa |
| Good evening | こんばんは | konbanwa |
| Good night | おやすみなさい | oyasuminasai |
| See you later | じゃあ、また | jaa, mata |
| Goodbye (formal, long parting) | さようなら | sayounara |
| Long time no see | お久しぶりです | o-hisashiburi desu |

### Meeting people
| English | Japanese | Romaji |
|---|---|---|
| Nice to meet you | はじめまして | hajimemashite |
| Please treat me kindly (said on first meeting) | よろしくお願いします | yoroshiku onegaishimasu |
| I am Lance | ランスです | Ransu desu |
| I am from Singapore | シンガポールから来ました | Shingapooru kara kimashita |
| What is your name? | お名前は何ですか | o-namae wa nan desu ka |

### How are you
| English | Japanese | Romaji |
|---|---|---|
| How are you? | お元気ですか | o-genki desu ka |
| I am well, thank you | 元気です、ありがとうございます | genki desu, arigatou gozaimasu |
| How is it going? (casual) | 調子はどう | choushi wa dou |
| Not bad | まあまあです | maa maa desu |
| I am a little tired | ちょっと疲れました | chotto tsukaremashita |

### Politeness
| English | Japanese | Romaji |
|---|---|---|
| Thank you | ありがとうございます | arigatou gozaimasu |
| You are welcome | どういたしまして | dou itashimashite |
| Excuse me / Sorry (getting attention) | すみません | sumimasen |
| I am sorry | ごめんなさい | gomen nasai |
| Please (when requesting) | お願いします | onegaishimasu |
| Here you go / Go ahead | どうぞ | douzo |

### Getting by in conversation
| English | Japanese | Romaji |
|---|---|---|
| I do not speak Japanese well | 日本語があまり話せません | nihongo ga amari hanasemasen |
| Do you speak English? | 英語を話せますか | eigo o hanasemasu ka |
| One more time, please | もう一度お願いします | mou ichido onegaishimasu |
| Please speak slowly | ゆっくり話してください | yukkuri hanashite kudasai |
| I understand | わかりました | wakarimashita |
| I do not understand | わかりません | wakarimasen |
| Yes | はい | hai |
| No | いいえ | iie |

### Ordering and shopping
| English | Japanese | Romaji |
|---|---|---|
| This one, please | これをお願いします | kore o onegaishimasu |
| One coffee, please | コーヒーを一つお願いします | koohii o hitotsu onegaishimasu |
| How much is it? | いくらですか | ikura desu ka |
| The bill, please | お会計お願いします | o-kaikei onegaishimasu |
| It is delicious | おいしいです | oishii desu |

### Out and about
| English | Japanese | Romaji |
|---|---|---|
| Where is the station? | 駅はどこですか | eki wa doko desu ka |
| Is it alright? / Are you okay? | 大丈夫ですか | daijoubu desu ka |
| Please help me | 助けてください | tasukete kudasai |
