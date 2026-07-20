export type Player = 1 | 2;

export interface Shot {
  player: Player;
  angle: number;
  power: number;
  nonce: number;
}

export type ShotOutcome = "hit" | "miss";

export interface Vec2 {
  x: number;
  y: number;
}
