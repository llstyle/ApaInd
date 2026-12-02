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
// taus[алгоритм][точка][прогон] = τ Кендалла для одного прогона
const taus = Object.fromEntries(
  ALGORITHMS.map((a) => [a.key, VOTE_COUNTS.map(() => [])])
);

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
      taus[algo.key][point].push(
        kendallTau(order(algo, states[algo.key], subjects), trueOrder)
      );
    }
  });
}

const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
// Стандартная ошибка среднего: sd / sqrt(n)
const se = (xs) => {
  const m = mean(xs);
  const sd = Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
  return sd / Math.sqrt(xs.length);
};
const fmt = (x) => x.toFixed(3).replace(".", ",");

const table = [
  `| Голосов | ${ALGORITHMS.map((a) => a.title).join(" | ")} |`,
  `|---|${ALGORITHMS.map(() => "---").join("|")}|`,
  ...VOTE_COUNTS.map(
    (v, i) =>
      `| ${v} | ${ALGORITHMS.map(
        (a) => `${fmt(mean(taus[a.key][i]))} ± ${fmt(se(taus[a.key][i]))}`
      ).join(" | ")} |`
  ),
].join("\n");

console.log(table);

// Разность с первым алгоритмом (Эло) по одним и тем же прогонам: среднее ± стандартная ошибка.
// Все алгоритмы получают один журнал голосов, поэтому парное сравнение точнее сравнения столбцов.
const base = ALGORITHMS[0];
console.log(`\nРазность τ относительно «${base.title}» (парные прогоны)`);
for (const algo of ALGORITHMS.slice(1)) {
  const row = VOTE_COUNTS.map((v, i) => {
    const d = taus[algo.key][i].map((x, r) => x - taus[base.key][i][r]);
    return `${v}: ${fmt(mean(d))} ± ${fmt(se(d))}`;
  });
  console.log(`${algo.title}: ${row.join("; ")}`);
}