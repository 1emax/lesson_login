<template>
  <div>
    <div class="code-label">{{ label }}</div>
    <pre class="code-block"><code>{{ code }}</code></pre>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  label: string;
  code: string;
}>();
</script>

