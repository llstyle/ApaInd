// Точность Эло, Winrate и Glicko на голосах с заранее известным истинным порядком.
// Запуск: npm run experiment
import { expectedScore } from "../src/ranking/elo.js";
import { ALGORITHMS, kendallTau, order, replay } from "../src/ranking/index.js";
import { createRandom } from "./lib/random.js";

const RUNS = 100;
const SUBJECTS = 20;
const VOTE_COUNTS = [50, 100, 300, 1000];
const SPREAD = 200; // σ истинных рейтингов
const SEED = 42;

const rand = createRandom(SEED);
const maxVotes = Math.max(...VOTE_COUNTS);
const tauSum = Object.fromEntries(ALGORITHMS.map((a) => [a.key, VOTE_COUNTS.map(() => 0)]));

for (let run = 0; run < RUNS; run++) {
  const subjects = Array.from({ length: SUBJECTS }, (_, i) => ({ id: i + 1, name: `P${i + 1}` }));
  const strength = new Map(subjects.map((s) => [s.id, 1500 + SPREAD * rand.normal()]));
  const trueOrder = [...subjects]
    .sort((a, b) => strength.get(b.id) - strength.get(a.id))
    .map((s) => s.id);

  // Модель голосующего (Брэдли — Терри): случайная пара, A побеждает с вероятностью
  // 1 / (1 + 10^((R_B − R_A) / 400)) — при разнице 200 это ~76%.
  // Та же формула лежит в основе Эло и Glicko, так что модель им немного подыгрывает.
  const votes = [];
  for (let k = 0; k < maxVotes; k++) {
    const i = rand.int(SUBJECTS);
    let j = rand.int(SUBJECTS - 1);
    if (j >= i) j++; // любой, кроме i
    const [a, b] = [subjects[i].id, subjects[j].id];
    const aWins = rand.next() < expectedScore(strength.get(a), strength.get(b));
    votes.push(aWins ? { winner_id: a, loser_id: b } : { winner_id: b, loser_id: a });
  }

  replay(subjects, votes, (states, _vote, index) => {
    const point = VOTE_COUNTS.indexOf(index + 1);
    if (point === -1) return;
    for (const algo of ALGORITHMS) {
      tauSum[algo.key][point] += kendallTau(order(algo, states[algo.key], subjects), trueOrder);
    }
  });
}

const fmt = (x) => x.toFixed(3).replace(".", ",");
const table = [
  `| Голосов | ${ALGORITHMS.map((a) => a.title).join(" | ")} |`,
  `|---|${ALGORITHMS.map(() => "---").join("|")}|`,
  ...VOTE_COUNTS.map(
    (v, i) => `| ${v} | ${ALGORITHMS.map((a) => fmt(tauSum[a.key][i] / RUNS)).join(" | ")} |`
  ),
].join("\n");

console.log(table);
