<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  variant?: 'accent' | 'success' | 'warning' | 'error' | 'info' | 'muted';
  dot?: boolean;
  outline?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'muted',
  dot: false,
  outline: false
});

const badgeClasses = computed(() => {
  const classes = ['badge'];
  classes.push(`badge-${props.variant}`);
  if (props.dot) classes.push('badge-dot');
  if (props.outline) classes.push('badge-outline');
  return classes.join(' ');
});
</script>

<template>
  <span :class="badgeClasses">
    <slot />
  </span>
</template>
