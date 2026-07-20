import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const scores = db
    .prepare(
      "SELECT winner_name, score, created_at FROM scores ORDER BY score ASC, created_at ASC LIMIT 10"
    )
    .all();
  return NextResponse.json({ scores });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const winnerName = String(body.winner_name ?? "").trim().slice(0, 40);
  const score = Number(body.score);

  if (!winnerName || !Number.isFinite(score) || score <= 0) {
    return NextResponse.json(
      { error: "winner_name and a positive score are required" },
      { status: 400 }
    );
  }

  const db = getDb();
  db.prepare("INSERT INTO scores (winner_name, score) VALUES (?, ?)").run(winnerName, score);
  return NextResponse.json({ ok: true });
}
