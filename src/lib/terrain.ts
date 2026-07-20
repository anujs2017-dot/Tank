export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 440;
export const TANK_WIDTH = 36;
export const TANK_HEIGHT = 20;
export const HIT_RADIUS = 18;

export function generateTerrain(): number[] {
  const heights: number[] = [];
  const baseline = CANVAS_HEIGHT - 150;
  const amp1 = 35 + Math.random() * 30;
  const amp2 = 12 + Math.random() * 18;
  const freq1 = 1.2 + Math.random() * 1.1;
  const freq2 = 3 + Math.random() * 2.5;
  const phase1 = Math.random() * Math.PI * 2;
  const phase2 = Math.random() * Math.PI * 2;

  for (let x = 0; x <= CANVAS_WIDTH; x++) {
    const t = x / CANVAS_WIDTH;
    const y =
      baseline -
      amp1 * Math.sin(t * Math.PI * freq1 + phase1) -
      amp2 * Math.sin(t * Math.PI * freq2 + phase2);
    heights.push(y);
  }
  return heights;
}

export function terrainHeightAt(terrain: number[], x: number): number {
  const clamped = Math.max(0, Math.min(terrain.length - 1, x));
  const lower = Math.floor(clamped);
  const upper = Math.min(terrain.length - 1, lower + 1);
  const frac = clamped - lower;
  return terrain[lower] + (terrain[upper] - terrain[lower]) * frac;
}

export function tankX(player: 1 | 2): number {
  return player === 1 ? CANVAS_WIDTH * 0.12 : CANVAS_WIDTH * 0.88;
}
