<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  progress: number;
  size?: 'sm' | 'md' | 'lg';
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md'
});

// Clamp progress between 0 and 100
const safeProgress = computed(() => {
  return Math.min(Math.max(props.progress, 0), 100);
});

const barClasses = computed(() => {
  const classes = ['progress'];
  if (props.size && props.size !== 'md') {
    classes.push(`progress-${props.size}`);
  }
  return classes.join(' ');
});
</script>

<template>
  <div :class="barClasses">
    <div 
      class="progress-bar" 
      :style="{ width: `${safeProgress}%` }"
    ></div>
  </div>
</template>
