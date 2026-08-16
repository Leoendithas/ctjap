import type { Phrase } from "../types";

type PhraseBrowserProps = {
  phrases: Phrase[];
  expandedCategories: Set<string>;
  expandedPhrases: Set<string>;
  query: string;
  canSpeak: boolean;
  onToggleCategory: (category: string) => void;
  onTogglePhrase: (phraseId: string) => void;
  onQueryChange: (query: string) => void;
  onSpeak: (phrase: Phrase) => void;
};

const groupByCategory = (phrases: Phrase[]) =>
  phrases.reduce<Map<string, Phrase[]>>((groups, phrase) => {
    const existing = groups.get(phrase.category) ?? [];
    existing.push(phrase);
    groups.set(phrase.category, existing);
    return groups;
  }, new Map());

export default function PhraseBrowser({
  phrases,
  expandedCategories,
  expandedPhrases,
  query,
  canSpeak,
  onToggleCategory,
  onTogglePhrase,
  onQueryChange,
  onSpeak,
}: PhraseBrowserProps) {
  const normalizedQuery = query.trim().toLowerCase();
  const filteredPhrases = normalizedQuery
    ? phrases.filter(
        (phrase) =>
          phrase.en.toLowerCase().includes(normalizedQuery) ||
          phrase.romaji.toLowerCase().includes(normalizedQuery),
      )
    : phrases;
  const categoryGroups = groupByCategory(filteredPhrases);

  return (
    <section className="browse" aria-label="Phrase browser">
      <label className="search">
        <span>Filter phrases</span>
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Try hello, coffee, slow..."
        />
      </label>

      {filteredPhrases.length === 0 ? (
        <div className="empty-state">No phrases match that filter.</div>
      ) : (
        Array.from(categoryGroups.entries()).map(([category, categoryPhrases]) => {
          const isExpanded = expandedCategories.has(category);
          return (
            <section className="category" key={category}>
              <button
                className="category-toggle"
                type="button"
                onClick={() => onToggleCategory(category)}
                aria-expanded={isExpanded}
              >
                <span>{isExpanded ? "⌄" : "›"}</span>
                <strong>{category}</strong>
                <em>{categoryPhrases.length}</em>
              </button>

              {isExpanded ? (
                <div className="phrase-list">
                  {categoryPhrases.map((phrase) => {
                    const phraseExpanded = expandedPhrases.has(phrase.id);
                    return (
                      <article className="phrase-row" key={phrase.id}>
                        <button
                          className="phrase-copy"
                          type="button"
                          onClick={() => onTogglePhrase(phrase.id)}
                          aria-expanded={phraseExpanded}
                        >
                          <span className="english">{phrase.en}</span>
                          <span className="romaji">{phrase.romaji}</span>
                          <span className="japanese">{phrase.ja}</span>
                        </button>
                        <button
                          className="speak-button"
                          type="button"
                          onClick={() => onSpeak(phrase)}
                          disabled={!canSpeak}
                          aria-label={`Speak ${phrase.en} in Japanese`}
                          title={canSpeak ? "Speak Japanese phrase" : "No Japanese voice available"}
                        >
                          ▶
                        </button>
                        {phraseExpanded && phrase.note ? (
                          <p className="phrase-note">{phrase.note}</p>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              ) : null}
            </section>
          );
        })
      )}
    </section>
  );
}
