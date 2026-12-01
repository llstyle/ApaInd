import { createRouter, createWebHistory } from "vue-router";
import VoteView from "./views/VoteView.vue";
import AlgorithmView from "./views/AlgorithmView.vue";
import CompareView from "./views/CompareView.vue";

const routes = [
  { path: "/", name: "vote", component: VoteView },
  { path: "/:algo(elo|winrate|glicko)", name: "algorithm", component: AlgorithmView },
  { path: "/compare", name: "compare", component: CompareView },
  // Старые адреса страницы рейтинга.
  {
    path: "/leaderboard/:algo?",
    redirect: (to) => (to.params.algo ? `/${to.params.algo}` : "/compare"),
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});
