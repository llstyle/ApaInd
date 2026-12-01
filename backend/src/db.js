import Database from "better-sqlite3";
import { DB_PATH } from "./config.js";
import { computeRankings } from "./ranking/index.js";

export const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS subjects (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL UNIQUE,
    semester   INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS votes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    winner_id  INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    loser_id   INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS seen_pairs (
    session_id TEXT NOT NULL,
    low_id     INTEGER NOT NULL,
    high_id    INTEGER NOT NULL,
    PRIMARY KEY (session_id, low_id, high_id)
  );
`);

// Рейтинги в базе не хранятся: src/ranking/ пересчитывает их из лога голосов.

export function getSubjects() {
  return db
    .prepare(`SELECT id, name, semester FROM subjects ORDER BY id`)
    .all();
}

export function getVotes() {
  return db
    .prepare(`SELECT id, winner_id, loser_id, created_at FROM votes ORDER BY id`)
    .all();
}

export function getRankings() {
  return computeRankings(getSubjects(), getVotes());
}
