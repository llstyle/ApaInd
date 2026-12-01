<template>
  <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
    <h1 class="text-xl font-bold sm:text-[1.6rem]">
      Рейтинг <span :style="{ color: ALGO_COLORS[algoKey] }">{{ algo?.title ?? ALGO_SHORT[algoKey] }}</span>
    </h1>
    <LiveBadge :status="status" />
  </div>

  <div v-if="error" class="mt-5 text-center text-bad">{{ error }}</div>

  <p v-if="!rankings" class="mt-4 text-dim">Загрузка рейтинга…</p>
  <p v-else-if="!algo" class="mt-4 text-dim">Алгоритм не найден.</p>

  <template v-else>
    <section
      class="mt-4 mb-4 rounded-xl border border-l-4 border-line bg-surface p-3.5 sm:p-4"
      :style="{ borderLeftColor: ALGO_COLORS[algo.key] }"
    >
      <p class="max-w-200 text-sm leading-relaxed text-dim sm:text-[0.92rem]">{{ ALGO_INFO[algo.key]?.description }}</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <span class="rounded-full bg-bg px-2.5 py-0.5 text-xs text-dim tabular-nums">
          Всего голосов: <strong class="text-text">{{ rankings.totalVotes }}</strong>
        </span>
        <span
          v-for="param in ALGO_INFO[algo.key]?.params ?? []"
          :key="param"
          class="rounded-full bg-bg px-2.5 py-0.5 text-xs text-dim"
        >
          {{ param }}
        </span>
      </div>
    </section>

    <section class="overflow-x-auto rounded-xl border border-line bg-surface">
      <table
        class="w-full border-collapse text-sm sm:text-[0.92rem] [&_td]:border-b [&_td]:border-line [&_td]:px-2 [&_td]:py-2.5 sm:[&_td]:px-3 [&_th]:border-b [&_th]:border-line [&_th]:px-2 [&_th]:py-2.5 sm:[&_th]:px-3 [&_th]:text-left [&_th]:text-[0.78rem] [&_th]:font-semibold [&_th]:tracking-wide [&_th]:whitespace-nowrap [&_th]:text-dim [&_th]:uppercase"
      >
        <thead>
          <tr>
            <th class="w-8 sm:w-12">#</th>
            <th>Предмет</th>
            <th class="w-24 sm:w-56">{{ valueHeader(algo.key) }}</th>
            <th v-for="col in columns" :key="col.header" class="hidden text-right! sm:table-cell">{{ col.header }}</th>
          </tr>
        </thead>
        <TransitionGroup
          tag="tbody"
          move-class="transition-transform duration-600 ease-smooth motion-reduce:transition-none"
        >
          <tr
            v-for="(row, index) in algo.rows"
            :key="row.id"
            class="cursor-pointer hover:bg-surface-hover"
            :class="{ 'motion-safe:animate-row-flash': changeOf(algo.key, row.id) }"
            @click="selected = row"
          >
            <td class="font-semibold text-dim tabular-nums">
              {{ index + 1 }}
              <span
                v-if="changeOf(algo.key, row.id)?.rankShift"
                :key="changeOf(algo.key, row.id).token"
                class="ml-1 animate-fade-late text-[0.7rem] font-bold"
                :class="changeOf(algo.key, row.id).rankShift > 0 ? 'text-good' : 'text-bad'"
              >
                {{ changeOf(algo.key, row.id).rankShift > 0 ? "▲" : "▼"
                }}{{ Math.abs(changeOf(algo.key, row.id).rankShift) }}
              </span>
            </td>
            <td>
              <div class="flex items-center gap-3">
                <img
                  v-if="subjectImage(row.name)"
                  :src="subjectImage(row.name)"
                  alt=""
                  class="hidden h-9 w-13.5 shrink-0 rounded-md sm:block"
                />
                <div class="leading-snug">
                  {{ row.name }}
                  <div class="text-xs text-dim">{{ row.semester }} семестр</div>
                </div>
              </div>
            </td>
            <td>
              <div class="font-semibold whitespace-nowrap tabular-nums" :style="{ color: ALGO_COLORS[algo.key] }">
                {{ formatValue(row) }}
                <span
                  v-if="changeOf(algo.key, row.id)"
                  :key="changeOf(algo.key, row.id).token"
                  class="ml-1 animate-fade-late text-[0.85em]"
                  :class="changeOf(algo.key, row.id).delta >= 0 ? 'text-good' : 'text-bad'"
                >
                  {{ formatDelta(changeOf(algo.key, row.id).delta, row.decimals) }}
                </span>
              </div>
              <div class="text-xs text-dim tabular-nums sm:hidden">{{ subValue(algo.key, row) }}</div>
              <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-bg">
                <div
                  class="h-full rounded-full transition-[width] duration-600 ease-smooth"
                  :style="{ width: barWidth(row), backgroundColor: ALGO_COLORS[algo.key] }"
                ></div>
              </div>
            </td>
            <td
              v-for="col in columns"
              :key="col.header"
              class="hidden text-right whitespace-nowrap text-dim tabular-nums sm:table-cell"
            >
              {{ col.cell(row) }}
            </td>
          </tr>
        </TransitionGroup>
      </table>
    </section>
  </template>

  <SubjectStatsModal
    v-if="selected"
    :subject="selected"
    :rankings="rankings"
    :change-of="changeOf"
    @close="selected = null"
  />
</template>

<script setup>
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import LiveBadge from "../components/LiveBadge.vue";
import SubjectStatsModal from "../components/SubjectStatsModal.vue";
import { useRankings } from "../composables/useRankings.js";
import { ALGO_COLORS, ALGO_INFO, ALGO_SHORT } from "../algorithms.js";
import { formatDelta, formatValue, subValue, valueHeader } from "../format.js";
import { subjectImage } from "../subjectImages.js";

const route = useRoute();
const { rankings, error, status, changeOf } = useRankings();
const selected = ref(null);

const algoKey = computed(() => route.params.algo);
const algo = computed(() => rankings.value?.algorithms.find((a) => a.key === algoKey.value) ?? null);

// Колонки после основного значения.
const columns = computed(() => {
  const votes = { header: "Голосов", cell: (row) => row.games };
  if (algoKey.value === "winrate") {
    return [
      { header: "Побед", cell: (row) => `${row.wins} из ${row.games}` },
      { header: "Доля побед", cell: (row) => (row.raw == null ? "—" : `${row.raw.toFixed(1)}%`) },
    ];
  }
  if (algoKey.value === "glicko") {
    return [{ header: "Отклонение RD", cell: (row) => `± ${Math.round(row.rd)}` }, votes];
  }
  return [votes];
});

const valueRange = computed(() => {
  const values = algo.value?.rows.map((r) => r.value) ?? [];
  return { min: Math.min(...values), max: Math.max(...values) };
});

// Winrate — проценты, шкала абсолютная. Рейтинги — от худшего к лучшему в таблице.
function barWidth(row) {
  if (row.unit === "%") return `${Math.max(0, Math.min(100, row.value))}%`;
  const { min, max } = valueRange.value;
  if (max === min) return "50%";
  return `${8 + (92 * (row.value - min)) / (max - min)}%`;
}
</script>
