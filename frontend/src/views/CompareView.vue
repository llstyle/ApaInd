<template>
  <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
    <h1 class="text-xl font-bold sm:text-[1.6rem]">Сравнение алгоритмов</h1>
    <LiveBadge :status="status" />
  </div>

  <div v-if="error" class="mt-5 text-center text-bad">{{ error }}</div>

  <p v-if="!rankings" class="mt-4 text-dim">Загрузка…</p>

  <template v-else>
    <div class="mt-4 flex flex-wrap items-center gap-2 text-[0.82rem] text-dim sm:gap-x-3 sm:text-[0.9rem]">
      <span class="rounded-full border border-line bg-surface px-3 py-1 tabular-nums">
        Всего голосов: <strong class="text-text">{{ rankings.totalVotes }}</strong>
      </span>
      <span
        v-for="pair in rankings.agreement"
        :key="pair.a + pair.b"
        class="rounded-full border border-line bg-surface px-3 py-1 tabular-nums"
        title="Коэффициент Кендалла τ: 1 — порядки совпадают, 0 — не связаны, −1 — противоположны"
      >
        {{ ALGO_SHORT[pair.a] }} ↔ {{ ALGO_SHORT[pair.b] }}:
        τ = <strong class="text-text">{{ pair.tau.toFixed(2) }}</strong>
      </span>
    </div>

    <p class="mt-5 text-sm text-dim sm:text-[0.92rem]">
      Выберите предмет, чтобы увидеть его место и рейтинг в каждом алгоритме.
    </p>

    <section v-for="group in groups" :key="group.semester" class="mt-6">
      <h2 class="mb-3 text-sm font-semibold tracking-wide text-dim uppercase">{{ group.semester }} семестр</h2>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="subject in group.subjects"
          :key="subject.id"
          type="button"
          class="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface p-2.5 text-left transition-colors hover:border-accent hover:bg-surface-hover"
          @click="selected = subject"
        >
          <img
            v-if="subjectImage(subject.name)"
            :src="subjectImage(subject.name)"
            alt=""
            class="h-11 w-16.5 shrink-0 rounded-lg sm:h-12 sm:w-18"
          />
          <span class="leading-snug font-medium">{{ subject.name }}</span>
        </button>
      </div>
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
import LiveBadge from "../components/LiveBadge.vue";
import SubjectStatsModal from "../components/SubjectStatsModal.vue";
import { useRankings } from "../composables/useRankings.js";
import { ALGO_SHORT } from "../algorithms.js";
import { subjectImage } from "../subjectImages.js";

const { rankings, error, status, changeOf } = useRankings();
const selected = ref(null);

// Предметы по семестрам, внутри — в порядке добавления.
const groups = computed(() => {
  const rows = rankings.value?.algorithms[0]?.rows ?? [];
  const bySemester = new Map();
  for (const row of [...rows].sort((a, b) => a.semester - b.semester || a.id - b.id)) {
    if (!bySemester.has(row.semester)) bySemester.set(row.semester, []);
    bySemester.get(row.semester).push({ id: row.id, name: row.name, semester: row.semester });
  }
  return [...bySemester].map(([semester, subjects]) => ({ semester, subjects }));
});
</script>
