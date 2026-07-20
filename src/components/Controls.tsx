"use client";

interface ControlsProps {
  playerName: string;
  chancesLeft: number;
  triesPerTurn: number;
  angle: number;
  power: number;
  disabled: boolean;
  onAngleChange: (value: number) => void;
  onPowerChange: (value: number) => void;
  onFire: () => void;
}

export default function Controls({
  playerName,
  chancesLeft,
  triesPerTurn,
  angle,
  power,
  disabled,
  onAngleChange,
  onPowerChange,
  onFire,
}: ControlsProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-white/90 p-3 shadow-lg">
      <div className="text-sm font-semibold text-zinc-800">
        {playerName}&apos;s turn{" "}
        <span className="font-normal text-zinc-500">
          · chance {triesPerTurn - chancesLeft + 1}/{triesPerTurn}
        </span>
      </div>

      <label className="flex flex-col gap-1 text-xs text-zinc-600">
        Angle: {angle}°
        <input
          type="range"
          min={5}
          max={85}
          value={angle}
          disabled={disabled}
          onChange={(e) => onAngleChange(Number(e.target.value))}
          className="w-full accent-blue-600"
        />
      </label>

      <label className="flex flex-col gap-1 text-xs text-zinc-600">
        Power: {power}
        <input
          type="range"
          min={10}
          max={120}
          value={power}
          disabled={disabled}
          onChange={(e) => onPowerChange(Number(e.target.value))}
          className="w-full accent-red-600"
        />
      </label>

      <button
        onClick={onFire}
        disabled={disabled}
        className="rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white transition-colors disabled:opacity-50"
      >
        {disabled ? "Firing…" : "Fire!"}
      </button>
    </div>
  );
}
