<template>
  <!-- Телефон: картинка слева, текст справа. С sm: — картинка сверху. -->
  <div
    class="relative flex items-center gap-4 rounded-2xl border p-3 text-left transition-all duration-300 ease-smooth motion-reduce:translate-none! motion-reduce:scale-none! sm:flex-col sm:items-stretch sm:gap-0 sm:pb-6 sm:text-center"
    :class="stateClass"
    :aria-disabled="disabled"
    @click="!disabled && $emit('select', subject)"
  >
    <span
      v-if="state === 'winner'"
      class="absolute top-2.5 right-3 z-1 grid size-7 place-items-center rounded-full bg-good font-extrabold text-white motion-safe:animate-check-pop"
      aria-hidden="true"
    >
      ✓
    </span>
    <img
      v-if="image"
      :src="image"
      alt=""
      width="480"
      height="320"
      class="aspect-[3/2] w-28 shrink-0 rounded-xl object-cover sm:mb-4 sm:w-full"
      draggable="false"
    />
    <div class="min-w-0 pr-6 sm:pr-0">
      <span class="mb-1.5 inline-block rounded-full bg-accent/15 px-2.5 py-0.5 text-xs text-dim sm:mb-3">
        {{ subject.semester }} семестр
      </span>
      <div class="leading-snug font-semibold sm:text-lg">{{ subject.name }}</div>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { subjectImage } from "../subjectImages.js";

const props = defineProps({
  subject: {
    type: Object,
    required: true,
  },
  /** "idle" | "winner" | "loser" */
  state: {
    type: String,
    default: "idle",
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});

defineEmits(["select"]);

const image = computed(() => subjectImage(props.subject.name));

const stateClass = computed(() => {
  if (props.state === "winner") {
    return "scale-104 border-good bg-good/8 shadow-[0_0_0_4px_rgb(22_163_74/0.18),0_12px_32px_rgb(26_29_46/0.12)] motion-safe:animate-winner-pop";
  }
  if (props.state === "loser") {
    return "scale-94 border-line bg-surface opacity-35 grayscale-70";
  }
  if (props.disabled) return "border-line bg-surface";
  return "cursor-pointer border-line bg-surface hover:-translate-y-0.5 hover:border-accent hover:bg-surface-hover active:translate-y-0 active:scale-98";
});
</script>
