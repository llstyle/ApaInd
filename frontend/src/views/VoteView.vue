<template>
  <h1 class="mb-5 text-center text-xl font-bold sm:mb-8 sm:text-[1.6rem]">Какой предмет вам понравился больше?</h1>

  <div v-if="error" class="mt-5 text-center text-bad">{{ error }}</div>

  <template v-else>
    <Transition
      mode="out-in"
      enter-active-class="transition duration-300 ease-smooth motion-reduce:transition-none"
      enter-from-class="translate-y-3.5 opacity-0"
      leave-active-class="transition-opacity duration-200 motion-reduce:transition-none"
      leave-to-class="opacity-0"
    >
      <div
        v-if="pair.length === 2"
        :key="pairKey"
        class="grid grid-cols-1 items-stretch gap-2 sm:grid-cols-[1fr_auto_1fr] sm:gap-4"
      >
        <SubjectCard
          :subject="pair[0]"
          :state="cardState(pair[0])"
          :disabled="locked"
          @select="vote(pair[0], pair[1])"
        />
        <div class="flex items-center justify-center text-sm font-bold text-dim sm:text-xl">VS</div>
        <SubjectCard
          :subject="pair[1]"
          :state="cardState(pair[1])"
          :disabled="locked"
          @select="vote(pair[1], pair[0])"
        />
      </div>
      <p v-else class="text-center text-dim">Загрузка пары предметов…</p>
    </Transition>

    <div
      class="mx-auto mt-6 h-1 max-w-80 overflow-hidden rounded-full bg-surface transition-opacity"
      :class="cooldownActive ? 'opacity-100' : 'opacity-0'"
      role="progressbar"
      aria-label="Пауза до следующего голоса"
    >
      <div
        :key="cooldownToken"
        class="h-full origin-left scale-x-0 bg-accent"
        :class="{ 'animate-fill-x': cooldownActive }"
        :style="{ animationDuration: `${cooldownDuration}ms` }"
      ></div>
    </div>
  </template>

  <div class="mt-5 min-h-6 text-center text-[0.9rem] text-warn">{{ warning }}</div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import SubjectCard from "../components/SubjectCard.vue";
import { fetchPair, submitVote } from "../api.js";

const CHOICE_ANIMATION_MS = 650;

const pair = ref([]);
const error = ref("");
// Только при 429 от сервера.
const warning = ref("");

// "idle" | "chosen"
const phase = ref("idle");
const chosenId = ref(null);

const cooldownActive = ref(false);
const cooldownDuration = ref(0);
// Смена key перезапускает CSS-анимацию полоски.
const cooldownToken = ref(0);
let cooldownTimer = null;

const pairKey = computed(() => pair.value.map((s) => s.id).join("-"));
const locked = computed(() => phase.value !== "idle" || cooldownActive.value);

function cardState(subject) {
  if (phase.value !== "chosen") return "idle";
  return subject.id === chosenId.value ? "winner" : "loser";
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function startCooldown(ms) {
  clearTimeout(cooldownTimer);
  cooldownDuration.value = ms;
  cooldownToken.value++;
  cooldownActive.value = true;
  cooldownTimer = setTimeout(() => {
    cooldownActive.value = false;
  }, ms);
}

async function loadPair() {
  error.value = "";
  try {
    const data = await fetchPair();
    pair.value = data.pair;
  } catch (err) {
    error.value = err.message;
  }
}

async function vote(winner, loser) {
  if (locked.value) return;

  phase.value = "chosen";
  chosenId.value = winner.id;
  warning.value = "";

  const animation = delay(CHOICE_ANIMATION_MS);

  try {
    const result = await submitVote(winner.id, loser.id);
    // Отсчёт от ответа сервера: полоска не закончится раньше серверного кулдауна.
    startCooldown(result.cooldownMs ?? 0);

    const [next] = await Promise.all([fetchPair(), animation]);
    pair.value = next.pair;
  } catch (err) {
    if (err.status === 429) {
      startCooldown(err.body?.retryAfterMs ?? 1000);
      warning.value = err.message;
    } else {
      error.value = err.message;
    }
  } finally {
    phase.value = "idle";
    chosenId.value = null;
  }
}

onMounted(loadPair);
onUnmounted(() => clearTimeout(cooldownTimer));
</script>
