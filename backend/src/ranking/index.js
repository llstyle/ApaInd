/**
 * Интерфейс модуля алгоритма:
 *   key, title            — идентификатор и название
 *   initial()             — начальное состояние предмета
 *   update(winner, loser) — новые состояния после голоса (входные не меняются)
 *   score(state)          — число для сортировки (больше — выше)
 *   describe(state)       — что показать в таблице
 */

import * as elo from "./elo.js";
import * as winrate from "./winrate.js";
import * as glicko from "./glicko.js";

export const ALGORITHMS = [elo, winrate, glicko];

export function replay(subjects, votes, onStep, algorithms = ALGORITHMS) {
  const states = {};
  for (const algo of algorithms) {
    states[algo.key] = new Map(subjects.map((s) => [s.id, algo.initial()]));
  }

  votes.forEach((vote, index) => {
    for (const algo of algorithms) {
      const map = states[algo.key];
      const winner = map.get(vote.winner_id);
      const loser = map.get(vote.loser_id);
      if (!winner || !loser) continue; // голос за удалённый предмет

      const next = algo.update(winner, loser);
      map.set(vote.winner_id, next.winner);
      map.set(vote.loser_id, next.loser);
    }
    onStep?.(states, vote, index);
  });

  return states;
}

// При равном score — по названию, чтобы порядок был детерминированным.
export function order(algo, stateMap, subjects) {
  return [...subjects]
    .sort(
      (a, b) =>
        algo.score(stateMap.get(b.id)) - algo.score(stateMap.get(a.id)) ||
        a.name.localeCompare(b.name, "ru")
    )
    .map((s) => s.id);
}

// τ Кендалла за O(n²) — для десятков предметов достаточно.
export function kendallTau(orderA, orderB) {
  const n = orderA.length;
  if (n < 2) return 1;
  const posB = new Map(orderB.map((id, i) => [id, i]));
  let concordant = 0;
  let discordant = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (posB.get(orderA[i]) < posB.get(orderA[j])) concordant++;
      else discordant++;
    }
  }
  return (concordant - discordant) / ((n * (n - 1)) / 2);
}

export function computeRankings(subjects, votes) {
  const states = replay(subjects, votes);

  const games = new Map(subjects.map((s) => [s.id, 0]));
  for (const v of votes) {
    if (games.has(v.winner_id)) games.set(v.winner_id, games.get(v.winner_id) + 1);
    if (games.has(v.loser_id)) games.set(v.loser_id, games.get(v.loser_id) + 1);
  }

  const byId = new Map(subjects.map((s) => [s.id, s]));
  const orders = {};

  const algorithms = ALGORITHMS.map((algo) => {
    const map = states[algo.key];
    orders[algo.key] = order(algo, map, subjects);
    return {
      key: algo.key,
      title: algo.title,
      rows: orders[algo.key].map((id) => ({
        id,
        name: byId.get(id).name,
        semester: byId.get(id).semester,
        games: games.get(id),
        ...algo.describe(map.get(id)),
      })),
    };
  });

  const agreement = [];
  for (let i = 0; i < ALGORITHMS.length; i++) {
    for (let j = i + 1; j < ALGORITHMS.length; j++) {
      const a = ALGORITHMS[i].key;
      const b = ALGORITHMS[j].key;
      agreement.push({ a, b, tau: kendallTau(orders[a], orders[b]) });
    }
  }

  return { totalVotes: votes.length, algorithms, agreement };
}

// Точка 0 — места до первого голоса.
export function placeHistory(subjects, votes, subjectId) {
  const placeOf = (states) => {
    const places = {};
    for (const algo of ALGORITHMS) {
      places[algo.key] = order(algo, states[algo.key], subjects).indexOf(subjectId) + 1;
    }
    return places;
  };

  const history = [];
  const initialStates = replay(subjects, []);
  history.push({ vote: 0, involved: false, ...placeOf(initialStates) });

  replay(subjects, votes, (states, vote, index) => {
    history.push({
      vote: index + 1,
      involved: vote.winner_id === subjectId || vote.loser_id === subjectId,
      ...placeOf(states),
    });
  });

  return history;
}
