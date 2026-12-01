<template>
  <div class="mx-auto px-4 pt-4 pb-16 md:pt-6" :class="route.name === 'vote' ? 'max-w-225' : 'max-w-280'">
    <header ref="header" class="relative mb-6 flex items-center gap-2 md:mb-8">
      <a
        href="https://utm.md"
        target="_blank"
        rel="noopener"
        class="shrink-0 md:mr-3 md:border-r md:border-line md:pr-5"
        title="Технический университет Молдовы"
      >
        <img src="/utm-logo.png" alt="UTM — Технический университет Молдовы" class="h-8 w-auto md:h-9" />
      </a>

      <!-- Широкий экран: все пункты в строку. -->
      <nav class="hidden items-center gap-1 md:flex" aria-label="Основное меню">
        <router-link
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="flex items-center gap-2 rounded-lg px-4 py-2 font-semibold whitespace-nowrap transition-colors"
          :class="isActive(link) ? 'bg-surface text-text shadow-sm' : 'text-dim hover:text-text'"
        >
          <span v-if="link.color" class="size-2.5 rounded-full" :style="{ backgroundColor: link.color }"></span>
          {{ link.label }}
        </router-link>
      </nav>

      <!-- Узкий экран: текущая страница + кнопка меню. -->
      <button
        type="button"
        class="ml-auto flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-surface py-2 pr-3 pl-3.5 font-semibold shadow-sm md:hidden"
        :aria-expanded="menuOpen"
        aria-controls="mobile-menu"
        aria-label="Меню"
        @click="menuOpen = !menuOpen"
      >
        <span v-if="current?.color" class="size-2.5 rounded-full" :style="{ backgroundColor: current.color }"></span>
        <span>{{ current?.label ?? "Меню" }}</span>
        <span class="relative ml-1 block h-3.5 w-4.5" aria-hidden="true">
          <span
            class="absolute left-0 h-0.5 w-full rounded-full bg-text transition-all duration-200"
            :class="menuOpen ? 'top-1.5 rotate-45' : 'top-0'"
          ></span>
          <span
            class="absolute top-1.5 left-0 h-0.5 w-full rounded-full bg-text transition-opacity duration-200"
            :class="menuOpen ? 'opacity-0' : 'opacity-100'"
          ></span>
          <span
            class="absolute left-0 h-0.5 w-full rounded-full bg-text transition-all duration-200"
            :class="menuOpen ? 'top-1.5 -rotate-45' : 'top-3'"
          ></span>
        </span>
      </button>

      <Transition
        enter-active-class="transition duration-200 ease-smooth motion-reduce:transition-none"
        enter-from-class="-translate-y-2 opacity-0"
        leave-active-class="transition duration-150 motion-reduce:transition-none"
        leave-to-class="-translate-y-2 opacity-0"
      >
        <nav
          v-if="menuOpen"
          id="mobile-menu"
          class="absolute top-full right-0 left-0 z-20 mt-2 rounded-2xl border border-line bg-surface p-2 shadow-xl md:hidden"
          aria-label="Основное меню"
        >
          <router-link
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="flex items-center gap-3 rounded-xl px-4 py-3 font-semibold transition-colors"
            :class="isActive(link) ? 'bg-accent/10 text-text' : 'text-dim active:bg-surface-hover'"
          >
            <span
              class="size-2.5 rounded-full"
              :style="{ backgroundColor: link.color ?? 'transparent' }"
            ></span>
            {{ link.label }}
          </router-link>
        </nav>
      </Transition>
    </header>
    <router-view />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { ALGO_COLORS, ALGO_SHORT } from "./algorithms.js";

const route = useRoute();
const header = ref(null);
const menuOpen = ref(false);

const links = [
  { to: "/", label: "Голосование" },
  ...["elo", "winrate", "glicko"].map((key) => ({
    to: `/${key}`,
    label: ALGO_SHORT[key],
    color: ALGO_COLORS[key],
  })),
  { to: "/compare", label: "Сравнение" },
];

const isActive = (link) => route.path === link.to;
const current = computed(() => links.find(isActive));

// Закрываем меню при переходе, клике мимо и по Esc.
watch(() => route.path, () => (menuOpen.value = false));

function onClickOutside(e) {
  if (menuOpen.value && !header.value?.contains(e.target)) menuOpen.value = false;
}
function onKey(e) {
  if (e.key === "Escape") menuOpen.value = false;
}

onMounted(() => {
  document.addEventListener("click", onClickOutside);
  document.addEventListener("keydown", onKey);
});
onUnmounted(() => {
  document.removeEventListener("click", onClickOutside);
  document.removeEventListener("keydown", onKey);
});
</script>
