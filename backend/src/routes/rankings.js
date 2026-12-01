import { Router } from "express";
import { getRankings } from "../db.js";

export const rankingsRouter = Router();

// GET /api/rankings — таблицы всех алгоритмов и τ Кендалла между ними.
rankingsRouter.get("/", (req, res) => {
  res.json(getRankings());
});
