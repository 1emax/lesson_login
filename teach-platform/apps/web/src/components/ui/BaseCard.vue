<script setup lang="ts">
import { computed, useSlots } from 'vue';

interface Props {
  interactive?: boolean;
  statusLine?: 'accent' | 'success' | 'warning' | 'error';
  glow?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  interactive: false,
  glow: false
});

const slots = useSlots();
const hasHeader = computed(() => !!slots.header);
const hasFooter = computed(() => !!slots.footer);

const cardClasses = computed(() => {
  const classes = ['card'];
  if (props.interactive) classes.push('card-interactive');
  if (props.statusLine) classes.push(`card--${props.statusLine}`);
  if (props.glow) classes.push('card--glow');
  return classes.join(' ');
});
</script>

<template>
  <div :class="cardClasses">
    <!-- Header -->
    <div v-if="hasHeader" class="card-header">
      <slot name="header" />
    </div>

    <!-- Body -->
    <div class="card-body">
      <slot />
    </div>

    <!-- Footer -->
    <div v-if="hasFooter" class="card-footer">
      <slot name="footer" />
    </div>
  </div>
</template>
