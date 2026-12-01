import { Router } from "express";
import { getRankings, getSubjects, getVotes } from "../db.js";
import { addSseClient } from "../events.js";
import { placeHistory } from "../ranking/index.js";

export const subjectsRouter = Router();

// GET /api/subjects
subjectsRouter.get("/", (req, res) => {
  res.json(getSubjects());
});

// GET /api/subjects/stream — SSE: событие `rankings`.
subjectsRouter.get("/stream", (req, res) => {
  addSseClient(req, res, [
    { event: "rankings", data: { ...getRankings(), lastVote: null } },
  ]);
});

// GET /api/subjects/:id/history — место предмета в каждом алгоритме после каждого голоса.
subjectsRouter.get("/:id/history", (req, res) => {
  const id = Number(req.params.id);
  const subjects = getSubjects();
  const subject = subjects.find((s) => s.id === id);

  if (!subject) {
    return res.status(404).json({ error: "Предмет не найден" });
  }

  res.json({
    subject,
    total: subjects.length,
    history: placeHistory(subjects, getVotes(), id),
  });
});
