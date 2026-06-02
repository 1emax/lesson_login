<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue';
import { X } from '@lucide/vue';

interface Props {
  isOpen: boolean;
  title?: string;
  maxWidth?: string;
}

const props = withDefaults(defineProps<Props>(), {
  maxWidth: '520px'
});

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const close = () => {
  emit('close');
};

// Handle Escape key to close
const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.isOpen) {
    close();
  }
};

onMounted(() => {
  document.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown);
});

// Prevent body scroll when modal is open
watch(() => props.isOpen, (newVal) => {
  if (newVal) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
});
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="isOpen" class="modal-backdrop" @click="close">
        <Transition name="scale">
          <dialog v-if="isOpen" class="modal-dialog" open @click.stop :style="{ maxWidth }">
            
            <div class="dialog-header flex-between">
              <h2 v-if="title" class="text-xl">{{ title }}</h2>
              <button class="btn-icon btn-ghost" @click="close">
                <X :size="24" />
              </button>
            </div>

            <div class="dialog-body">
              <slot />
            </div>

            <div v-if="$slots.footer" class="dialog-footer">
              <slot name="footer" />
            </div>
          </dialog>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-dialog {
  background: var(--bg-card-solid, #0b1020);
  border: 1px solid var(--border-hover);
  border-radius: var(--radius-xl);
  color: var(--text);
  padding: 2rem;
  width: 90%;
  box-shadow: var(--shadow-lg);
  position: relative;
  /* Reset default dialog styles */
  margin: 0;
  max-height: 90vh;
  overflow-y: auto;
}

.dialog-header {
  margin-bottom: 1.25rem;
}

.dialog-header h2 {
  margin: 0;
}

.dialog-footer {
  margin-top: 1.5rem;
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
}

/* Animations */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.scale-enter-active,
.scale-leave-active {
  transition: all 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.scale-enter-from,
.scale-leave-to {
  opacity: 0;
  transform: scale(0.95) translateY(-10px);
}
</style>
