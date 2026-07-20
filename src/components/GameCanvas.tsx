"use client";

import { useCallback, useEffect, useRef } from "react";
import { initialVelocity, stepProjectile } from "@/lib/physics";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  HIT_RADIUS,
  TANK_HEIGHT,
  TANK_WIDTH,
  tankX,
  terrainHeightAt,
} from "@/lib/terrain";
import type { Player, Shot, ShotOutcome, Vec2 } from "@/lib/types";

interface GameCanvasProps {
  terrain: number[];
  currentPlayer: Player;
  previewAngle: number;
  shot: Shot | null;
  explosion: Vec2 | null;
  onResolve: (outcome: ShotOutcome, impact: Vec2) => void;
}

const TANK_COLORS: Record<Player, string> = { 1: "#2563eb", 2: "#dc2626" };

export default function GameCanvas({
  terrain,
  currentPlayer,
  previewAngle,
  shot,
  explosion,
  onResolve,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;
    const ctx = canvas.getContext("2d");
    ctx?.scale(dpr, dpr);
  }, []);

  const drawScene = useCallback(
    (ctx: CanvasRenderingContext2D, extra?: { projectile?: Vec2; trail?: Vec2[] }) => {
      const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      sky.addColorStop(0, "#8ecdf0");
      sky.addColorStop(1, "#d8f3ec");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.fillStyle = "#fff6c8";
      ctx.beginPath();
      ctx.arc(CANVAS_WIDTH - 70, 60, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, CANVAS_HEIGHT);
      for (let x = 0; x <= CANVAS_WIDTH; x += 4) {
        ctx.lineTo(x, terrainHeightAt(terrain, x));
      }
      ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.closePath();
      const grass = ctx.createLinearGradient(0, CANVAS_HEIGHT - 200, 0, CANVAS_HEIGHT);
      grass.addColorStop(0, "#6cbf4f");
      grass.addColorStop(1, "#2f7a2a");
      ctx.fillStyle = grass;
      ctx.fill();

      for (const player of [1, 2] as Player[]) {
        const x = tankX(player);
        const groundY = terrainHeightAt(terrain, x);
        drawTank(ctx, x, groundY, player, player === currentPlayer ? previewAngle : null);
      }

      if (extra?.trail && extra.trail.length > 1) {
        ctx.strokeStyle = "rgba(60,60,60,0.4)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        extra.trail.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();
      }

      if (extra?.projectile) {
        ctx.fillStyle = "#1f2937";
        ctx.beginPath();
        ctx.arc(extra.projectile.x, extra.projectile.y, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (explosion) {
        const burst = ctx.createRadialGradient(
          explosion.x,
          explosion.y,
          2,
          explosion.x,
          explosion.y,
          32
        );
        burst.addColorStop(0, "#fff7c2");
        burst.addColorStop(0.5, "#ff8a3d");
        burst.addColorStop(1, "rgba(255,60,0,0)");
        ctx.fillStyle = burst;
        ctx.beginPath();
        ctx.arc(explosion.x, explosion.y, 32, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    [terrain, currentPlayer, previewAngle, explosion]
  );

  useEffect(() => {
    if (shot) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    drawScene(ctx);
  }, [shot, drawScene]);

  useEffect(() => {
    if (!shot) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    const direction: 1 | -1 = shot.player === 1 ? 1 : -1;
    const startX = tankX(shot.player);
    let pos: Vec2 = { x: startX, y: terrainHeightAt(terrain, startX) - TANK_HEIGHT };
    let vel = initialVelocity(shot.angle, shot.power, direction);

    const opponent: Player = shot.player === 1 ? 2 : 1;
    const opponentX = tankX(opponent);
    const opponentPos: Vec2 = {
      x: opponentX,
      y: terrainHeightAt(terrain, opponentX) - TANK_HEIGHT / 2,
    };

    const trail: Vec2[] = [];
    let raf = 0;
    let lastTime: number | null = null;

    function frame(time: number) {
      if (lastTime === null) lastTime = time;
      const dt = Math.min((time - lastTime) / 1000, 0.032);
      lastTime = time;

      const stepped = stepProjectile(pos, vel, dt);
      pos = stepped.pos;
      vel = stepped.vel;
      trail.push({ ...pos });
      if (trail.length > 50) trail.shift();

      const dx = pos.x - opponentPos.x;
      const dy = pos.y - opponentPos.y;
      const hitOpponent = Math.hypot(dx, dy) <= HIT_RADIUS;
      const groundY = terrainHeightAt(terrain, pos.x);
      const hitGround = pos.y >= groundY;
      const outOfBounds =
        pos.x < -20 || pos.x > CANVAS_WIDTH + 20 || pos.y > CANVAS_HEIGHT + 80;

      if (ctx) drawScene(ctx, { projectile: pos, trail });

      if (hitOpponent) {
        onResolve("hit", opponentPos);
        return;
      }
      if (hitGround || outOfBounds) {
        onResolve("miss", { x: pos.x, y: Math.min(pos.y, groundY) });
        return;
      }

      raf = requestAnimationFrame(frame);
    }

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // Only re-run when a new shot is fired; onResolve/drawScene closures from
    // this render already capture the correct player/angle/power for this shot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shot]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full rounded-xl shadow-lg"
      style={{ aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}` }}
    />
  );
}

function drawTank(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  player: Player,
  aimAngle: number | null
) {
  const color = TANK_COLORS[player];
  const bodyTop = groundY - TANK_HEIGHT;

  ctx.fillStyle = color;
  ctx.fillRect(x - TANK_WIDTH / 2, bodyTop, TANK_WIDTH, TANK_HEIGHT);

  ctx.beginPath();
  ctx.arc(x, bodyTop, 8, Math.PI, 0);
  ctx.fill();

  const angle = aimAngle ?? 40;
  const direction = player === 1 ? 1 : -1;
  const angleRad = (angle * Math.PI) / 180;
  const barrelLength = 26;
  const endX = x + Math.cos(angleRad) * barrelLength * direction;
  const endY = bodyTop - Math.sin(angleRad) * barrelLength;

  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, bodyTop);
  ctx.lineTo(endX, endY);
  ctx.stroke();
}
