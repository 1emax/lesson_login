<template>
  <div class="progress" :aria-label="`${value}%`">
    <div class="progress__bar" :style="{ width: `${safeValue}%` }"></div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  value: number;
}>();

const safeValue = computed(() => Math.max(0, Math.min(100, props.value)));
</script>

