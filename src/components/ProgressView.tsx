import { buildSession, summarizeProgress, type ProgressState } from "../lib/scheduler";
import type { Phrase } from "../types";

type ProgressViewProps = {
  phrases: Phrase[];
  progress: ProgressState;
};

export default function ProgressView({ phrases, progress }: ProgressViewProps) {
  const now = new Date();
  const summary = summarizeProgress(phrases, progress, now);
  const nextSession = buildSession(phrases, progress, now);

  return (
    <section className="progress-panel" aria-label="Progress">
      <div>
        <p className="eyebrow">Progress</p>
        <h2>{summary.studiedItems} scheduled items studied</h2>
        <p className="muted-copy">
          {summary.dueItems} due now. Next scheduled session has {nextSession.length} cards.
        </p>
      </div>

      <div className="box-grid" aria-label="Leitner boxes">
        {summary.boxCounts.map((count, index) => (
          <div className="box-stat" key={index + 1}>
            <strong>{count}</strong>
            <span>Box {index + 1}</span>
          </div>
        ))}
      </div>

      <div className="progress-meta">
        <span>{phrases.length} phrases in deck</span>
        <span>{summary.completedSessions} sessions completed</span>
      </div>
    </section>
  );
}
