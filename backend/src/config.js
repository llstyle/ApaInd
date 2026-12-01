// Импортировать раньше остальных модулей: .env должен загрузиться до чтения process.env.

import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BACKEND_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

// Явный путь — чтобы .env находился при запуске из любой папки.
dotenv.config({ path: path.join(BACKEND_DIR, ".env"), quiet: true });

function intFromEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`Переменная ${name} должна быть целым числом ≥ 0, получено: "${raw}"`);
  }
  return value;
}

export const IS_PRODUCTION = process.env.NODE_ENV === "production";

export const PORT = intFromEnv("PORT", 3001);

// В production — 127.0.0.1: снаружи сервер доступен только через nginx.
// Пусто — слушать все интерфейсы.
export const HOST = process.env.HOST || undefined;

export const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

// Относительный путь — от папки backend/.
export const DB_PATH = path.resolve(BACKEND_DIR, process.env.DB_PATH || "database.sqlite");

export const VOTE_COOLDOWN_MS = intFromEnv("VOTE_COOLDOWN_MS", 2000);

// Собранный фронтенд (npm run build в frontend/). Если папки нет — сервер отдаёт только API.
export const FRONTEND_DIST = path.resolve(
  BACKEND_DIR,
  process.env.FRONTEND_DIST || "../frontend/dist"
);
