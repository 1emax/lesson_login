<template>
  <div class="auth-layout">
    <div class="auth-content">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.auth-layout {
  min-height: 100vh;
  background: var(--bg-primary);
}

.auth-content {
  width: 100%;
}
</style>
