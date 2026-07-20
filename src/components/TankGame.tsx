"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Controls from "./Controls";
import GameCanvas from "./GameCanvas";
import HighscoreBoard from "./HighscoreBoard";
import { generateTerrain } from "@/lib/terrain";
import type { Player, Shot, ShotOutcome, Vec2 } from "@/lib/types";

type Screen = "setup" | "playing" | "gameover";

const DEFAULT_ANGLE = 45;
const DEFAULT_POWER = 55;
const TRIES_PER_TURN = 3;

export default function TankGame() {
  const [screen, setScreen] = useState<Screen>("setup");
  const [p1Input, setP1Input] = useState("");
  const [p2Input, setP2Input] = useState("");
  const [names, setNames] = useState<Record<Player, string>>({ 1: "Player 1", 2: "Player 2" });

  const [terrain, setTerrain] = useState<number[] | null>(null);
  const [currentPlayer, setCurrentPlayer] = useState<Player>(1);
  const [chancesLeft, setChancesLeft] = useState(TRIES_PER_TURN);
  const [shotsFired, setShotsFired] = useState<Record<Player, number>>({ 1: 0, 2: 0 });

  const [angle, setAngle] = useState(DEFAULT_ANGLE);
  const [power, setPower] = useState(DEFAULT_POWER);
  const [activeShot, setActiveShot] = useState<Shot | null>(null);
  const [shotNonce, setShotNonce] = useState(0);
  const [explosion, setExplosion] = useState<Vec2 | null>(null);

  const [winner, setWinner] = useState<Player | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "error">("idle");
  const [highscoreRefresh, setHighscoreRefresh] = useState(0);
  const saveAttempted = useRef(false);

  function startGame() {
    setNames({ 1: p1Input.trim() || "Player 1", 2: p2Input.trim() || "Player 2" });
    setTerrain(generateTerrain());
    setCurrentPlayer(1);
    setChancesLeft(TRIES_PER_TURN);
    setShotsFired({ 1: 0, 2: 0 });
    setAngle(DEFAULT_ANGLE);
    setPower(DEFAULT_POWER);
    setActiveShot(null);
    setExplosion(null);
    setWinner(null);
    setSaveState("idle");
    saveAttempted.current = false;
    setScreen("playing");
  }

  function fire() {
    if (activeShot) return;
    const nextNonce = shotNonce + 1;
    setShotNonce(nextNonce);
    setActiveShot({ player: currentPlayer, angle, power, nonce: nextNonce });
  }

  const handleResolve = useCallback(
    (outcome: ShotOutcome, impact: Vec2) => {
      const shooter = currentPlayer;
      setActiveShot(null);
      setShotsFired((prev) => ({ ...prev, [shooter]: prev[shooter] + 1 }));
      setExplosion(impact);

      if (outcome === "hit") {
        setWinner(shooter);
        setScreen("gameover");
        return;
      }

      window.setTimeout(() => setExplosion(null), 350);

      if (chancesLeft > 1) {
        setChancesLeft(chancesLeft - 1);
      } else {
        setChancesLeft(TRIES_PER_TURN);
        setCurrentPlayer(shooter === 1 ? 2 : 1);
      }
    },
    [currentPlayer, chancesLeft]
  );

  useEffect(() => {
    if (screen !== "gameover" || !winner || saveAttempted.current) return;
    saveAttempted.current = true;
    fetch("/api/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ winner_name: names[winner], score: shotsFired[winner] }),
    })
      .then((res) => {
        setSaveState(res.ok ? "saved" : "error");
        setHighscoreRefresh((n) => n + 1);
      })
      .catch(() => setSaveState("error"));
  }, [screen, winner, names, shotsFired]);

  if (screen === "setup") {
    return (
      <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-6 bg-gradient-to-b from-sky-200 to-emerald-100 p-4">
        <h1 className="text-3xl font-extrabold text-zinc-800">🎯 Tank Duel</h1>
        <div className="flex w-full max-w-sm flex-col gap-3 rounded-xl bg-white/90 p-5 shadow-lg">
          <label className="flex flex-col gap-1 text-sm text-zinc-700">
            Player 1 name
            <input
              value={p1Input}
              onChange={(e) => setP1Input(e.target.value)}
              placeholder="Player 1"
              maxLength={20}
              className="rounded-lg border border-zinc-300 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-zinc-700">
            Player 2 name
            <input
              value={p2Input}
              onChange={(e) => setP2Input(e.target.value)}
              placeholder="Player 2"
              maxLength={20}
              className="rounded-lg border border-zinc-300 px-3 py-2"
            />
          </label>
          <button
            onClick={startGame}
            className="mt-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-bold text-white"
          >
            Start Game
          </button>
        </div>
        <HighscoreBoard refreshKey={highscoreRefresh} />
      </div>
    );
  }

  if (!terrain) return null;

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-3 bg-gradient-to-b from-sky-100 to-emerald-50 p-3">
      <div className="flex w-full max-w-4xl flex-row gap-3">
        <div className="flex-1">
          <GameCanvas
            terrain={terrain}
            currentPlayer={currentPlayer}
            previewAngle={angle}
            shot={activeShot}
            explosion={explosion}
            onResolve={handleResolve}
          />
        </div>

        <div className="flex w-48 flex-col gap-3 sm:w-56">
          {screen === "playing" && (
            <Controls
              playerName={names[currentPlayer]}
              chancesLeft={chancesLeft}
              triesPerTurn={TRIES_PER_TURN}
              angle={angle}
              power={power}
              disabled={!!activeShot}
              onAngleChange={setAngle}
              onPowerChange={setPower}
              onFire={fire}
            />
          )}

          {screen === "gameover" && winner && (
            <div className="flex flex-col gap-2 rounded-xl bg-white/90 p-4 text-center shadow-lg">
              <div className="text-lg font-extrabold text-emerald-700">
                🎉 {names[winner]} wins!
              </div>
              <div className="text-xs text-zinc-600">
                Won in {shotsFired[winner]} shot{shotsFired[winner] === 1 ? "" : "s"}
              </div>
              {saveState === "error" && (
                <div className="text-xs text-red-600">Couldn&apos;t save score — check connection.</div>
              )}
              <button
                onClick={() => setScreen("setup")}
                className="mt-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-bold text-white"
              >
                Play Again
              </button>
            </div>
          )}

          <HighscoreBoard refreshKey={highscoreRefresh} />
        </div>
      </div>
    </div>
  );
}
