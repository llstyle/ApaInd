import { Router } from "express";
import { VOTE_COOLDOWN_MS } from "../config.js";
import { db, getRankings } from "../db.js";
import { broadcast } from "../events.js";

export const voteRouter = Router();

function pairKey(idA, idB) {
  // (3,7) и (7,3) — одна пара.
  return idA < idB ? [idA, idB] : [idB, idA];
}

// GET /api/pair — случайная пара, которую сессия ещё не оценивала (если все — любая).
voteRouter.get("/pair", (req, res) => {
  const sessionId = req.sessionId;
  const subjects = db.prepare(`SELECT id FROM subjects`).all();

  if (subjects.length < 2) {
    return res
      .status(400)
      .json({ error: "Нужно хотя бы 2 предмета в базе (запустите seed)." });
  }

  const seen = new Set(
    db
      .prepare(
        `SELECT low_id, high_id FROM seen_pairs WHERE session_id = ?`
      )
      .all(sessionId)
      .map((row) => `${row.low_id}-${row.high_id}`)
  );

  const ids = subjects.map((s) => s.id);
  const allPairs = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      allPairs.push([ids[i], ids[j]]);
    }
  }

  const unseenPairs = allPairs.filter(
    ([a, b]) => !seen.has(`${a}-${b}`)
  );

  const pool = unseenPairs.length > 0 ? unseenPairs : allPairs;
  const [idA, idB] = pool[Math.floor(Math.random() * pool.length)];

  const placeholders = db
    .prepare(`SELECT id, name, semester FROM subjects WHERE id IN (?, ?)`)
    .all(idA, idB);

  const shuffled =
    Math.random() < 0.5 ? placeholders : [...placeholders].reverse();

  res.json({ pair: shuffled });
});


// sessionId -> время последнего голоса. В памяти: перезапуск сервера сбрасывает кулдауны.
const lastVoteAt = new Map();
const MAX_TRACKED_SESSIONS = 10_000;

// Чтобы Map не рос бесконечно.
function pruneCooldowns(now) {
  if (lastVoteAt.size < MAX_TRACKED_SESSIONS) return;
  for (const [id, at] of lastVoteAt) {
    if (now - at >= VOTE_COOLDOWN_MS) lastVoteAt.delete(id);
  }
}

// POST /api/vote { winnerId, loserId }. Чаще раза в VOTE_COOLDOWN_MS — 429 с retryAfterMs.
voteRouter.post("/vote", (req, res) => {
  const sessionId = req.sessionId;
  const { winnerId, loserId } = req.body ?? {};

  const now = Date.now();
  const waitMs = (lastVoteAt.get(sessionId) ?? 0) + VOTE_COOLDOWN_MS - now;
  if (waitMs > 0) {
    res.set("Retry-After", String(Math.ceil(waitMs / 1000)));
    return res.status(429).json({
      error: "Слишком часто — подождите немного перед следующим голосом.",
      retryAfterMs: waitMs,
    });
  }

  if (
    !Number.isInteger(winnerId) ||
    !Number.isInteger(loserId) ||
    winnerId === loserId
  ) {
    return res.status(400).json({ error: "Некорректные winnerId/loserId" });
  }

  const findSubject = db.prepare(`SELECT id, name FROM subjects WHERE id = ?`);
  const winner = findSubject.get(winnerId);
  const loser = findSubject.get(loserId);

  if (!winner || !loser) {
    return res.status(404).json({ error: "Предмет не найден" });
  }

  const applyVote = db.transaction(() => {
    db.prepare(
      `INSERT INTO votes (winner_id, loser_id, session_id) VALUES (?, ?, ?)`
    ).run(winner.id, loser.id, sessionId);

    const [lowId, highId] = pairKey(winner.id, loser.id);
    db.prepare(
      `INSERT OR IGNORE INTO seen_pairs (session_id, low_id, high_id) VALUES (?, ?, ?)`
    ).run(sessionId, lowId, highId);
  });

  applyVote();
  pruneCooldowns(now);
  lastVoteAt.set(sessionId, now);

  broadcast("rankings", { ...getRankings(), lastVote: { winner, loser } });

  res.json({ ok: true, cooldownMs: VOTE_COOLDOWN_MS });
});
