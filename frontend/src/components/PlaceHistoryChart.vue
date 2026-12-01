<template>
  <Line v-if="chartData" :data="chartData" :options="chartOptions" />
  <p v-else class="text-dim">Пока нет голосов.</p>
</template>

<script setup>
import { computed } from "vue";
import { Line } from "vue-chartjs";
import {
  Chart as ChartJS,
  Tooltip,
  Legend,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
} from "chart.js";
import { ALGO_COLORS } from "../algorithms.js";

ChartJS.register(Tooltip, Legend, LineElement, PointElement, LinearScale, CategoryScale);

// Больше точек не видно глазу, а отрисовка тормозит.
const MAX_POINTS = 300;

const props = defineProps({
  /** [{ vote, elo, winrate, glicko }] */
  history: { type: Array, required: true },
  algorithms: { type: Array, required: true },
  total: { type: Number, required: true },
});

const points = computed(() => {
  const h = props.history;
  if (h.length <= MAX_POINTS) return h;
  const step = Math.ceil(h.length / MAX_POINTS);
  const sampled = h.filter((_, i) => i % step === 0);
  if (sampled.at(-1) !== h.at(-1)) sampled.push(h.at(-1));
  return sampled;
});

const chartData = computed(() => {
  if (props.history.length < 2) return null;
  return {
    labels: points.value.map((p) => p.vote),
    datasets: props.algorithms.map((algo) => ({
      label: algo.title,
      data: points.value.map((p) => p[algo.key]),
      borderColor: ALGO_COLORS[algo.key],
      backgroundColor: ALGO_COLORS[algo.key],
      stepped: true,
      borderWidth: 2,
      pointRadius: 0,
    })),
  };
});

// На узком экране график 2:1 слишком низкий.
const narrow = window.matchMedia("(max-width: 639px)").matches;

const chartOptions = computed(() => ({
  responsive: true,
  aspectRatio: narrow ? 1.2 : 2,
  animation: false,
  interaction: { mode: "index", intersect: false },
  plugins: {
    legend: { labels: { color: "#1a1d2e", boxWidth: narrow ? 24 : 40 } },
    tooltip: {
      callbacks: {
        title: (items) => `После голоса №${items[0].label}`,
        label: (item) => `${item.dataset.label}: ${item.parsed.y} место`,
      },
    },
  },
  scales: {
    y: {
      reverse: true, // 1-е место сверху
      min: 1,
      max: props.total,
      ticks: { stepSize: 1, color: "#686d85" },
      grid: { color: "#e2e6ef" },
      title: { display: true, text: "Место", color: "#686d85" },
    },
    x: {
      ticks: { color: "#686d85", maxTicksLimit: 10 },
      grid: { color: "#e2e6ef" },
      title: { display: true, text: "Номер голоса", color: "#686d85" },
    },
  },
}));
</script>
