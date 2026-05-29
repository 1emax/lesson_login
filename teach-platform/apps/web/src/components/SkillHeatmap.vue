<template>
  <div class="heatmap">
    <div class="heatmap__corner"></div>
    <div v-for="student in students" :key="student.id" class="heatmap__head">{{ student.name }}</div>
    <template v-for="row in appStore.skillMatrix" :key="row.concept">
      <div class="heatmap__label">{{ row.concept }}</div>
      <div
        v-for="(score, index) in row.scores"
        :key="`${row.concept}-${index}`"
        class="heatmap__cell"
        :class="cellClass(score)"
        :title="`${students[index]?.name}: ${row.concept}`"
      >
        {{ scoreLabel(score) }}
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useAppStore } from "@/stores/app";
import type { User } from "@/types/domain";

const appStore = useAppStore();
const primaryGroup = computed(() => appStore.groups[0]);
const students = computed(() =>
  primaryGroup.value.studentIds
    .map((studentId) => appStore.users.find((user) => user.id === studentId))
    .filter((student): student is User => Boolean(student))
);

function cellClass(score: number) {
  if (score >= 3) return "heatmap__cell--green";
  if (score === 2) return "heatmap__cell--yellow";
  return "heatmap__cell--red";
}

function scoreLabel(score: number) {
  if (score >= 3) return "✓";
  if (score === 2) return "~";
  return "!";
}
</script>

<style scoped>
.heatmap {
  display: grid;
  grid-template-columns: 96px repeat(5, minmax(54px, 1fr));
  gap: 5px;
  overflow-x: auto;
}

.heatmap__head,
.heatmap__label {
  color: var(--text-muted);
  font-size: 0.76rem;
  font-weight: 700;
}

.heatmap__head {
  text-align: center;
}

.heatmap__label {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 8px;
}

.heatmap__cell {
  min-height: 32px;
  border-radius: var(--radius-sm);
  display: grid;
  place-items: center;
  font-weight: 800;
}

.heatmap__cell--green {
  color: var(--success);
  background: var(--success-dim);
}

.heatmap__cell--yellow {
  color: var(--warning);
  background: var(--warning-dim);
}

.heatmap__cell--red {
  color: var(--error);
  background: var(--error-dim);
}
</style>
