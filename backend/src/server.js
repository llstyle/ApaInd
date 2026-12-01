import { PORT, HOST, FRONTEND_ORIGIN, FRONTEND_DIST, IS_PRODUCTION } from "./config.js"; // первым: загружает .env

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { db } from "./db.js"; // создаёт таблицы
import { closeAllClients } from "./events.js";
import { subjectsRouter } from "./routes/subjects.js";
import { voteRouter } from "./routes/vote.js";
import { rankingsRouter } from "./routes/rankings.js";

const SESSION_COOKIE = "elo_session_id";
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

const app = express();
app.disable("x-powered-by");
// За nginx на этой же машине: req.secure и req.ip берутся из X-Forwarded-*.
app.set("trust proxy", "loopback");

// ---------- API ----------

const api = express.Router();

// Нужен только если фронтенд открыт с другого адреса (в dev без прокси Vite).
api.use(cors({ origin: FRONTEND_ORIGIN, credentials: true }));
api.use(express.json({ limit: "10kb" }));
api.use(cookieParser());

// Анонимная сессия в cookie: нужна для seen_pairs и кулдауна, это не авторизация.
api.use((req, res, next) => {
  let sessionId = req.cookies[SESSION_COOKIE];
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    res.cookie(SESSION_COOKIE, sessionId, {
      httpOnly: true,
      maxAge: ONE_YEAR_MS,
      sameSite: "lax",
      secure: req.secure, // по HTTPS — только по HTTPS
    });
  }
  req.sessionId = sessionId;
  next();
});

api.use("/subjects", subjectsRouter);
api.use("/rankings", rankingsRouter);
api.use("/", voteRouter);

api.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

api.use((req, res) => {
  res.status(404).json({ error: "Не найдено" });
});

// Без stack trace наружу.
api.use((err, req, res, _next) => {
  console.error(err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({ error: status === 500 ? "Внутренняя ошибка сервера" : err.message });
});

app.use("/api", api);

// ---------- Фронтенд ----------

const indexHtml = path.join(FRONTEND_DIST, "index.html");

if (fs.existsSync(indexHtml)) {
  // Файлы в /assets содержат хэш в имени — их можно кэшировать надолго.
  app.use(
    "/assets",
    express.static(path.join(FRONTEND_DIST, "assets"), { immutable: true, maxAge: "1y" })
  );
  app.use(express.static(FRONTEND_DIST, { index: false, maxAge: "1h" }));

  // Адреса вроде /elo и /compare обрабатывает vue-router на клиенте.
  app.get("*", (req, res) => {
    res.set("Cache-Control", "no-cache");
    res.sendFile(indexHtml);
  });
  console.log(`Фронтенд раздаётся из ${FRONTEND_DIST}`);
} else if (IS_PRODUCTION) {
  console.warn(`Внимание: нет ${indexHtml} — соберите фронтенд (cd frontend && npm run build).`);
}

// ---------- Запуск и остановка ----------

const server = app.listen(PORT, HOST, () => {
  console.log(`Сервер запущен: http://${HOST ?? "localhost"}:${PORT}`);
});

// systemd при остановке/перезапуске шлёт SIGTERM.
function shutdown(signal) {
  console.log(`${signal}: останавливаю сервер…`);
  closeAllClients();
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
