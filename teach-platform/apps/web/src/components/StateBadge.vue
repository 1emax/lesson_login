<template>
  <span class="badge" :class="badgeClass">{{ label }}</span>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { StudentState } from "@/types/domain";

const props = defineProps<{
  state: StudentState;
}>();

const badgeClass = computed(() => {
  if (props.state === "blocked" || props.state === "stuck") return "badge--error";
  if (props.state === "silent_idle" || props.state === "fragile_success") return "badge--warning";
  if (props.state === "fast") return "badge--accent";
  if (props.state === "done_but_shallow") return "badge--muted";
  return "badge--success";
});

const label = computed(() => {
  const labels: Record<StudentState, string> = {
    exploring: "Активний",
    stuck: "Застряг",
    blocked: "Потрібна допомога",
    fast: "Швидкий",
    fragile_success: "Крихкий успіх",
    silent_idle: "Неактивний",
    done_but_shallow: "Готово, але поверхнево"
  };
  return labels[props.state];
});
</script>

