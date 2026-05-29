<template>
  <div class="card stat-card">
    <div class="card__body">
      <div class="stat-card__icon">
        <component :is="icon" :size="22" />
      </div>
      <div class="stat-card__value">{{ value }}</div>
      <div class="stat-card__label">{{ label }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component } from "vue";

defineProps<{
  icon: Component;
  value: string | number;
  label: string;
}>();
</script>

<style scoped>
.stat-card {
  min-height: 120px;
}

.stat-card__icon {
  color: var(--accent-bright);
  margin-bottom: 12px;
}

.stat-card__value {
  color: var(--text-bright);
  font-size: 1.8rem;
  font-weight: 800;
  line-height: 1;
}

.stat-card__label {
  color: var(--text-muted);
  margin-top: 6px;
  font-size: 0.86rem;
}
</style>

