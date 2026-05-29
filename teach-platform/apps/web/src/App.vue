<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useTheme } from './composables/useTheme';
import AuthLayout from './layouts/AuthLayout.vue';
import AppLayout from './layouts/AppLayout.vue';

// Initialize global theme state immediately
useTheme();

const route = useRoute();

// Dynamically resolve the layout component
const layoutComponent = computed(() => {
  if (route.meta.layout === 'auth') return AuthLayout;
  if (route.meta.layout === 'app') return AppLayout;
  return 'div'; // Fallback wrapper if no layout specified
});
</script>

<template>
  <component :is="layoutComponent">
    <RouterView />
  </component>
</template>
