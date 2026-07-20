"use client";

import { useEffect, useState } from "react";

interface ScoreRow {
  winner_name: string;
  score: number;
  created_at: string;
}

export default function HighscoreBoard({ refreshKey }: { refreshKey?: number }) {
  const [scores, setScores] = useState<ScoreRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/scores")
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setScores(data.scores ?? []);
      })
      .catch(() => {
        if (!cancelled) setScores([]);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return (
    <div className="w-full max-w-sm rounded-xl bg-white/90 p-4 shadow">
      <h2 className="mb-2 text-sm font-bold text-zinc-800">🏆 Fewest Shots to Win</h2>
      {scores === null && <p className="text-xs text-zinc-500">Loading…</p>}
      {scores?.length === 0 && (
        <p className="text-xs text-zinc-500">No games yet — be the first!</p>
      )}
      {scores && scores.length > 0 && (
        <ol className="flex flex-col gap-1 text-xs text-zinc-700">
          {scores.map((s, i) => (
            <li key={`${s.winner_name}-${s.created_at}-${i}`} className="flex justify-between">
              <span>
                {i + 1}. {s.winner_name}
              </span>
              <span className="font-mono">
                {s.score} shot{s.score === 1 ? "" : "s"}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
