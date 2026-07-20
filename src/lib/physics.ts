import type { Vec2 } from "./types";

export const GRAVITY = 520; // px/s^2
export const VELOCITY_SCALE = 6; // px/s per power unit

export function initialVelocity(angleDeg: number, power: number, direction: 1 | -1): Vec2 {
  const angleRad = (angleDeg * Math.PI) / 180;
  const speed = power * VELOCITY_SCALE;
  return {
    x: Math.cos(angleRad) * speed * direction,
    y: -Math.sin(angleRad) * speed,
  };
}

export function stepProjectile(pos: Vec2, vel: Vec2, dt: number): { pos: Vec2; vel: Vec2 } {
  const nextVel: Vec2 = { x: vel.x, y: vel.y + GRAVITY * dt };
  const nextPos: Vec2 = { x: pos.x + vel.x * dt, y: pos.y + vel.y * dt };
  return { pos: nextPos, vel: nextVel };
}
