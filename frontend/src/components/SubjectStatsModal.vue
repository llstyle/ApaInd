<template>
  <div
    class="fixed inset-0 z-10 flex items-end justify-center bg-black/30 backdrop-blur-[2px] sm:items-center sm:p-4"
    @click.self="$emit('close')"
  >
    <div
      class="max-h-[92dvh] w-full max-w-180 overflow-y-auto rounded-t-2xl border border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl sm:max-h-[90vh] sm:rounded-2xl sm:p-6"
      role="dialog"
      aria-modal="true"
      :aria-label="subject.name"
    >
      <div class="mb-4 flex items-start gap-3 sm:mb-5 sm:gap-4">
        <img
          v-if="subjectImage(subject.name)"
          :src="subjectImage(subject.name)"
          alt=""
          class="h-12 w-18 shrink-0 rounded-lg sm:h-16 sm:w-24"
        />
        <div class="min-w-0 flex-1">
          <h3 class="leading-snug font-bold sm:text-lg">{{ subject.name }}</h3>
          <p v-if="subject.semester" class="text-sm text-dim">{{ subject.semester }} семестр</p>
        </div>
        <button class="cursor-pointer px-1 text-xl leading-none text-dim hover:text-text" aria-label="Закрыть" @click="$emit('close')">
          ✕
        </button>
      </div>

      <div class="mb-5 grid grid-cols-3 gap-2 sm:mb-6 sm:gap-3">
        <div
          v-for="stat in stats"
          :key="stat.key"
          class="min-w-0 rounded-xl border border-t-3 border-line bg-bg/40 p-2.5 sm:p-3.5"
          :style="{ borderTopColor: ALGO_COLORS[stat.key] }"
        >
          <div class="flex flex-col gap-x-2 sm:flex-row sm:items-baseline sm:justify-between">
            <span class="font-semibold" :style="{ color: ALGO_COLORS[stat.key] }">{{ ALGO_SHORT[stat.key] }}</span>
            <span class="text-xs text-dim tabular-nums sm:text-[0.8rem]">{{ stat.place }} место из {{ stat.total }}</span>
          </div>
          <div class="mt-2 text-[0.65rem] tracking-wide text-dim uppercase sm:text-xs">{{ valueHeader(stat.key) }}</div>
          <div class="text-lg font-bold tabular-nums sm:text-2xl" :style="{ color: ALGO_COLORS[stat.key] }">
            {{ formatValue(stat.row) }}
            <span
              v-if="changeOf(stat.key, stat.row.id)"
              :key="changeOf(stat.key, stat.row.id).token"
              class="block animate-fade-late text-xs sm:ml-1 sm:inline sm:text-sm"
              :class="changeOf(stat.key, stat.row.id).delta >= 0 ? 'text-good' : 'text-bad'"
            >
              {{ formatDelta(changeOf(stat.key, stat.row.id).delta, stat.row.decimals) }}
            </span>
          </div>
          <div class="text-xs text-dim tabular-nums">{{ subValue(stat.key, stat.row) }}</div>
        </div>
      </div>

      <h4 class="mb-2 text-sm font-semibold text-dim">Место в каждом алгоритме по ходу голосования</h4>
      <PlaceHistoryChart :history="history" :algorithms="rankings?.algorithms ?? []" :total="historyTotal" />
      <p v-if="historyError" class="mt-2 text-sm text-bad">{{ historyError }}</p>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import PlaceHistoryChart from "./PlaceHistoryChart.vue";
import { fetchHistory } from "../api.js";
import { ALGO_COLORS, ALGO_SHORT } from "../algorithms.js";
import { formatDelta, formatValue, subValue, valueHeader } from "../format.js";
import { subjectImage } from "../subjectImages.js";

const props = defineProps({
  /** { id, name, semester } */
  subject: { type: Object, required: true },
  rankings: { type: Object, default: null },
  changeOf: { type: Function, required: true },
});

const emit = defineEmits(["close"]);

const history = ref([]);
const historyTotal = ref(0);
const historyError = ref("");

// Свежие данные предмета по каждому алгоритму — обновляются вместе с рейтингом.
const stats = computed(() =>
  (props.rankings?.algorithms ?? []).flatMap((algo) => {
    const index = algo.rows.findIndex((r) => r.id === props.subject.id);
    if (index === -1) return [];
    return [{ key: algo.key, row: algo.rows[index], place: index + 1, total: algo.rows.length }];
  })
);

async function loadHistory() {
  const id = props.subject.id;
  try {
    const data = await fetchHistory(id);
    if (props.subject.id !== id) return;
    history.value = data.history;
    historyTotal.value = data.total;
    historyError.value = "";
  } catch (err) {
    historyError.value = err.message;
  }
}

// Любой голос может сдвинуть место предмета — перезагружаем график.
watch(() => props.rankings?.totalVotes, loadHistory);
watch(
  () => props.subject.id,
  () => {
    history.value = [];
    loadHistory();
  }
);

function onKey(e) {
  if (e.key === "Escape") emit("close");
}

onMounted(() => {
  loadHistory();
  window.addEventListener("keydown", onKey);
});
onUnmounted(() => window.removeEventListener("keydown", onKey));
</script>
