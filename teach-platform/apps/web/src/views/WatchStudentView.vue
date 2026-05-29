<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useWatchStore } from '@/stores/watch';
import { useLessonStore } from '@/stores/lesson';
import BaseButton from '@/components/ui/BaseButton.vue';
import { X, Check } from '@lucide/vue';
import LearningView from '@/views/LearningView.vue'; // We re-use the student's view!

const route = useRoute();
const router = useRouter();
const watchStore = useWatchStore();
const lessonStore = useLessonStore();

const studentId = route.params.id as string || 'u_123';
const studentName = route.query.name as string || 'Студент';
const workspaceRef = ref<HTMLElement | null>(null);

const resolveHelp = () => {
  lessonStore.teacherResolveHelp(studentId);
};

const closeWatchMode = () => {
  router.push('/teacher/lesson/group-python-a');
};

// --- Magic: Live Cursor Broadcasting ---
const handleMouseMove = (e: MouseEvent) => {
  if (!workspaceRef.value) return;
  
  // Calculate relative 0-1 coordinates based on the workspace container
  const rect = workspaceRef.value.getBoundingClientRect();
  
  // Ensure the mouse is actually inside the workspace
  if (e.clientX >= rect.left && e.clientX <= rect.right &&
      e.clientY >= rect.top && e.clientY <= rect.bottom) {
        
    const relativeX = (e.clientX - rect.left) / rect.width;
    const relativeY = (e.clientY - rect.top) / rect.height;
    
    // Broadcast to store (Student sees this instantly via Pinia in this mockup)
    watchStore.updateTeacherCursor(relativeX, relativeY, 'Вчитель');
  }
};

onMounted(() => {
  // Start session
  watchStore.startWatching(studentId);
  window.addEventListener('mousemove', handleMouseMove);
});

onUnmounted(() => {
  // End session
  watchStore.stopWatching();
  window.removeEventListener('mousemove', handleMouseMove);
});
</script>

<template>
  <div class="watch-layout">
    
    <!-- Persistent Teacher Control Bar -->
    <header class="watch-header">
      <div class="flex items-center gap-md">
        <div class="live-indicator">
          <span class="pulse-dot"></span> LIVE
        </div>
        <div class="font-bold">Перегляд екрану: {{ studentName }}</div>
      </div>

      <div class="flex items-center gap-md">
        <BaseButton variant="success" size="sm" @click="resolveHelp">
          <Check :size="14" /> Позначити як вирішене
        </BaseButton>
        <BaseButton variant="ghost" size="sm" @click="closeWatchMode">
          <X :size="16" /> Закрити перегляд
        </BaseButton>
      </div>
    </header>

    <!-- The actual Student Workspace (Rendered inside a wrapper) -->
    <!-- We capture pointer events here to translate coordinates -->
    <div class="watch-workspace" ref="workspaceRef">
      <!-- Pointer events none on the inner view so teacher doesn't accidentally click student buttons -->
      <div class="pointer-blocker">
        <LearningView />
      </div>
    </div>
    
  </div>
</template>

<style scoped>
.watch-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  position: fixed;
  top: 0;
  left: 0;
  z-index: 10000;
  background: var(--bg-primary);
}

.watch-header {
  height: 50px;
  background: #0f172a;
  border-bottom: 2px solid var(--accent);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 1.5rem;
}

.live-indicator {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #ef4444;
  font-weight: 800;
  font-size: 0.8rem;
  letter-spacing: 1px;
}

.pulse-dot {
  width: 8px;
  height: 8px;
  background: #ef4444;
  border-radius: 50%;
  animation: pulse 1.5s infinite;
}

.watch-workspace {
  flex: 1;
  position: relative;
  overflow: hidden;
  /* Teacher's mouse movements inside this container are tracked */
}

.pointer-blocker {
  width: 100%;
  height: 100%;
  pointer-events: none; /* Prevents teacher from interacting with student's UI directly */
  opacity: 0.95;
}

@keyframes pulse {
  0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
  70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(239, 68, 68, 0); }
  100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
}
</style>
