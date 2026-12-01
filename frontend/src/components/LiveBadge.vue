<template>
  <span class="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[0.8rem] text-dim">
    <span
      class="size-2 rounded-full"
      :class="status === 'live' ? 'bg-good motion-safe:animate-live-pulse' : 'bg-warn'"
    ></span>
    {{ status === "live" ? "В реальном времени" : "Подключение…" }}
  </span>
</template>

<script setup>
defineProps({
  /** "connecting" | "live" */
  status: { type: String, required: true },
});
</script>
