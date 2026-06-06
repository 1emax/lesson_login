<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const scopeLabel = computed(() => {
  if (route.params.partId) return `Частина ${route.params.partId}`;
  if (route.params.themeId) return `Тема ${route.params.themeId}`;
  if (route.params.courseId) return `Курс ${route.params.courseId}`;
  return 'Новий контент';
});
</script>

<template>
  <div class="container-wide mt-xl">
    <h1 class="mb-sm">🤖 AI Генерація контенту</h1>
    <p class="text-secondary">Контекст: {{ scopeLabel }}</p>
  </div>
</template>
