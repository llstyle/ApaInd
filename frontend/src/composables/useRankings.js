import { onMounted, onUnmounted, ref } from "vue";
import { subscribeRankings } from "../api.js";

const HIGHLIGHT_MS = 2500;

/**
 * Живой рейтинг по SSE + подсветка изменений после каждого голоса.
 * changeOf(algoKey, id) → { delta, rankShift, token } в течение HIGHLIGHT_MS.
 */
export function useRankings() {
  const rankings = ref(null);
  const error = ref("");
  const status = ref("connecting");

  // "алгоритм:id" -> { delta, rankShift, token }
  const changes = ref({});
  const clearTimers = new Map();
  let changeToken = 0;
  let unsubscribe = null;

  const changeKey = (algoKey, id) => `${algoKey}:${id}`;

  function changeOf(algoKey, id) {
    return changes.value[changeKey(algoKey, id)];
  }

  function highlight(key, change) {
    changes.value = { ...changes.value, [key]: { ...change, token: ++changeToken } };
    clearTimeout(clearTimers.get(key));
    clearTimers.set(
      key,
      setTimeout(() => {
        const { [key]: _removed, ...rest } = changes.value;
        changes.value = rest;
        clearTimers.delete(key);
      }, HIGHLIGHT_MS)
    );
  }

  function applySnapshot({ lastVote: _vote, ...next }) {
    const prev = rankings.value;

    // При первой загрузке ничего не подсвечиваем.
    if (prev) {
      for (const algo of next.algorithms) {
        const prevAlgo = prev.algorithms.find((a) => a.key === algo.key);
        if (!prevAlgo) continue;
        const prevById = new Map(prevAlgo.rows.map((r, i) => [r.id, { ...r, place: i }]));
        algo.rows.forEach((row, place) => {
          const before = prevById.get(row.id);
          if (!before) return;
          const delta = row.value - before.value;
          const rankShift = before.place - place;
          const visible = Math.abs(delta) >= 0.5 * Math.pow(10, -row.decimals);
          if (visible || rankShift !== 0) {
            highlight(changeKey(algo.key, row.id), { delta, rankShift });
          }
        });
      }
    }

    rankings.value = next;
    error.value = "";
  }

  onMounted(() => {
    unsubscribe = subscribeRankings({
      onRankings: applySnapshot,
      onStatus: (s) => (status.value = s),
    });
  });

  onUnmounted(() => {
    unsubscribe?.();
    clearTimers.forEach((timer) => clearTimeout(timer));
  });

  return { rankings, error, status, changeOf };
}
