/**
 * npm run seed               — добавить новые предметы из data/subjects.json (голоса сохраняются)
 * npm run seed -- file.json  — взять другой файл
 * npm run seed -- --reset    — сначала удалить все предметы и голоса
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { db } from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_FILE = path.join(__dirname, "..", "data", "subjects.json");

function fail(message) {
  console.error(`Ошибка: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const reset = argv.includes("--reset");
  const fileArg = argv.find((arg) => !arg.startsWith("--"));
  return { reset, file: path.resolve(fileArg ?? DEFAULT_FILE) };
}

function loadSubjects(file) {
  let raw;
  try {
    raw = fs.readFileSync(file, "utf8");
  } catch (err) {
    fail(`не удалось прочитать файл ${file}: ${err.message}`);
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    fail(`файл ${file} не является корректным JSON: ${err.message}`);
  }

  if (!Array.isArray(data)) {
    fail(`в ${file} ожидается массив предметов [{ "name": ..., "semester": ... }]`);
  }

  const errors = [];
  const seen = new Set();
  const subjects = data.map((item, index) => {
    const where = `элемент #${index + 1}`;
    const name = typeof item?.name === "string" ? item.name.trim() : "";
    const semester = item?.semester;

    if (!name) errors.push(`${where}: поле "name" должно быть непустой строкой`);
    if (!Number.isInteger(semester) || semester < 1) {
      errors.push(`${where}: поле "semester" должно быть целым числом ≥ 1`);
    }
    if (name && seen.has(name)) errors.push(`${where}: предмет «${name}» повторяется`);
    seen.add(name);

    return { name, semester };
  });

  if (errors.length > 0) {
    fail(`в ${file} найдены проблемы:\n  - ${errors.join("\n  - ")}`);
  }
  if (subjects.length < 2) {
    fail("для голосования нужно хотя бы 2 предмета");
  }

  return subjects;
}

const { reset, file } = parseArgs(process.argv.slice(2));
const subjects = loadSubjects(file);

const exists = db.prepare(`SELECT 1 FROM subjects WHERE name = ?`);
const upsert = db.prepare(
  `INSERT INTO subjects (name, semester) VALUES (?, ?)
   ON CONFLICT(name) DO UPDATE SET semester = excluded.semester`
);

const seed = db.transaction(() => {
  if (reset) {
    db.exec(`
      DELETE FROM seen_pairs;
      DELETE FROM votes;
      DELETE FROM subjects;
      DELETE FROM sqlite_sequence
        WHERE name IN ('subjects', 'votes');
    `);
  }

  let added = 0;
  let updated = 0;
  for (const s of subjects) {
    if (exists.get(s.name)) updated++;
    else added++;
    upsert.run(s.name, s.semester);
  }
  return { added, updated };
});

const { added, updated } = seed();
const total = db.prepare(`SELECT COUNT(*) AS c FROM subjects`).get().c;

console.log(`Источник: ${path.relative(process.cwd(), file) || file}`);
if (reset) console.log("База очищена (--reset).");
console.log(`Добавлено: ${added}, обновлено: ${updated}. Всего в базе: ${total}.`);

if (!reset && total > subjects.length) {
  console.log(
    `В базе есть предметы, которых нет в файле (${total - subjects.length} шт.). ` +
      "Чтобы оставить только список из файла, запустите: npm run seed -- --reset"
  );
}
