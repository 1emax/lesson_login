<script setup lang="ts">
import { computed } from 'vue';
import { Loader2 } from '@lucide/vue';

interface Props {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';
  isLoading?: boolean;
  disabled?: boolean;
  block?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  isLoading: false,
  disabled: false,
  block: false,
  type: 'button'
});

const buttonClasses = computed(() => {
  const classes = ['btn'];
  if (props.variant) classes.push(`btn-${props.variant}`);
  if (props.size && props.size !== 'md') classes.push(`btn-${props.size}`);
  if (props.block) classes.push('btn-block');
  if (props.disabled || props.isLoading) classes.push('disabled');
  return classes.join(' ');
});
</script>

<template>
  <button 
    :class="buttonClasses" 
    :disabled="disabled || isLoading" 
    :type="type"
  >
    <!-- Loading spinner -->
    <Loader2 v-if="isLoading" class="animate-spin" :size="16" />
    
    <!-- Button Content -->
    <span v-if="isLoading && size !== 'icon' && size !== 'icon-sm'" class="ml-2">Завантаження...</span>
    <slot v-else />
  </button>
</template>

<style scoped>
.animate-spin {
  animation: spin 1s linear infinite;
}

.ml-2 {
  margin-left: 0.5rem;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>
