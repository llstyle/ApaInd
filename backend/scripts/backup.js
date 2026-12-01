/**
 * npm run backup                  — копия базы в backups/ рядом с backend/
 * npm run backup -- /path/to/dir  — в другую папку
 *
 * Безопасно при работающем сервере: используется онлайн-бэкап SQLite,
 * а не копирование файла (оно может захватить базу посреди записи).
 * Хранит последние KEEP копий, старые удаляет.
 */

import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { DB_PATH } from "../src/config.js";

const KEEP = 14;

const dir = path.resolve(process.argv[2] ?? path.join(path.dirname(DB_PATH), "backups"));
fs.mkdirSync(dir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19);
const target = path.join(dir, `database-${stamp}.sqlite`);

const db = new Database(DB_PATH, { readonly: true, fileMustExist: true });
await db.backup(target);
db.close();
console.log(`Бэкап сохранён: ${target}`);

const old = fs
  .readdirSync(dir)
  .filter((f) => /^database-.*\.sqlite$/.test(f))
  .sort()
  .slice(0, -KEEP);
for (const f of old) {
  fs.unlinkSync(path.join(dir, f));
  console.log(`Удалён старый бэкап: ${f}`);
}
