<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useWatchStore } from '@/stores/watch';
import { useLessonStore } from '@/stores/lesson';
import { socket } from '@/socket';
import BaseButton from '@/components/ui/BaseButton.vue';
import { X, Check, Terminal } from '@lucide/vue';

const route = useRoute();
const router = useRouter();
const watchStore = useWatchStore();
const lessonStore = useLessonStore();

const studentId = route.params.id as string || 'u_123';
const studentName = route.query.name as string || 'Студент';
const workspaceRef = ref<HTMLElement | null>(null);

const studentCode = ref('// Очікування трансляції коду від учня...');
const studentConsole = ref('> Terminal streaming ready...');
const studentStepIndex = ref(0);
const studentAttempts = ref(1);
const studentCursor = ref<{ x: number; y: number } | null>(null);
const defaultLiveLessonRoute = '/teacher/lesson/g_python_a';

const resolveHelp = () => {
  // Emit resolution event to socket to notify student
  socket.emit('teacher:resolveHelp', { studentId });
  lessonStore.teacherResolveHelp(studentId);
  router.push(defaultLiveLessonRoute);
};

const closeWatchMode = () => {
  router.push(defaultLiveLessonRoute);
};

// --- Magic: Live Cursor Broadcasting ---
const handleMouseMove = (e: MouseEvent) => {
  if (!workspaceRef.value) return;
  
  const rect = workspaceRef.value.getBoundingClientRect();
  
  if (e.clientX >= rect.left && e.clientX <= rect.right &&
      e.clientY >= rect.top && e.clientY <= rect.bottom) {
        
    const relativeX = (e.clientX - rect.left) / rect.width;
    const relativeY = (e.clientY - rect.top) / rect.height;
    
    watchStore.updateTeacherCursor(relativeX, relativeY, 'Вчитель');
  }
};

onMounted(() => {
  watchStore.startWatching(studentId);
  window.addEventListener('mousemove', handleMouseMove);

  // Listen for student workspace updates
  socket.on('student:workspaceUpdated', (payload: any) => {
    studentCode.value = payload.code;
    studentConsole.value = payload.consoleOutput;
    studentStepIndex.value = payload.currentStepIndex;
    studentAttempts.value = payload.attempts;
  });

  // Listen for student cursor moves
  socket.on('student:cursorMoved', (payload: any) => {
    studentCursor.value = {
      x: payload.x,
      y: payload.y
    };
  });
});

onUnmounted(() => {
  watchStore.stopWatching();
  window.removeEventListener('mousemove', handleMouseMove);
  socket.off('student:workspaceUpdated');
  socket.off('student:cursorMoved');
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
        <div class="font-bold text-bright">Спостереження: {{ studentName }}</div>
        <div class="text-xs text-muted font-mono" style="margin-left: 1rem;">
          Крок: {{ studentStepIndex + 1 }} • Спроба: {{ studentAttempts }}
        </div>
      </div>

      <div class="flex items-center gap-md">
        <BaseButton variant="success" size="sm" @click="resolveHelp">
          <Check :size="14" /> Вирішено
        </BaseButton>
        <BaseButton variant="ghost" size="sm" @click="closeWatchMode">
          <X :size="16" /> Закрити
        </BaseButton>
      </div>
    </header>

    <!-- Split Reconstructed Workspace -->
    <div class="watch-workspace" ref="workspaceRef">
      <div class="workspace-split">
        <!-- Left Editor preview -->
        <div class="panel code-panel flex-col">
          <div class="editor-header flex-between">
            <span class="text-xs text-muted font-mono">script.js (Екран учня)</span>
          </div>
          <div class="editor-body flex-1 relative">
            <textarea v-model="studentCode" readonly spellcheck="false" class="monospace-textarea"></textarea>
            
            <!-- Render the Student Cursor inside the editor panel -->
            <div 
              v-if="studentCursor" 
              class="student-live-cursor" 
              :style="{ 
                left: (studentCursor.x * 100) + '%', 
                top: (studentCursor.y * 100) + '%' 
              }"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" class="cursor-svg">
                <path d="M5.65376 21.3323C5.30903 21.6747 4.71429 21.4303 4.71429 20.9419V2.85303C4.71429 2.30232 5.38081 2.02676 5.76953 2.4169L21.4921 18.1973C21.8542 18.5608 21.597 19.183 21.084 19.183H12.9829C12.7533 19.183 12.5369 19.2891 12.394 19.4674L5.65376 21.3323Z" fill="#22c55e" stroke="white" stroke-width="1.5" />
              </svg>
              <div class="cursor-label">{{ studentName }}</div>
            </div>
          </div>
        </div>

        <!-- Right Terminal preview -->
        <div class="panel console-panel flex-col">
          <div class="editor-header flex items-center gap-xs">
            <Terminal :size="14" class="text-muted" />
            <span class="text-xs text-muted font-mono">Консоль / Результат</span>
          </div>
          <div class="terminal-body flex-1">
            <pre class="terminal-pre">{{ studentConsole }}</pre>
          </div>
        </div>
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
  flex-shrink: 0;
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
  background: var(--bg-secondary);
}

.workspace-split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  height: 100%;
  width: 100%;
}

.panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  border-right: 1px solid var(--border);
}
.panel:last-child {
  border-right: none;
}

.editor-header {
  background: rgba(15, 23, 42, 0.4);
  padding: 0.5rem 1rem;
  border-bottom: 1px solid var(--border);
  height: 36px;
  align-items: center;
}

.editor-body {
  position: relative;
  background: var(--bg-primary);
}

.monospace-textarea {
  width: 100%;
  height: 100%;
  background: transparent;
  border: none;
  resize: none;
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
  font-size: 14px;
  color: #e2e8f0;
  padding: 1rem;
  outline: none;
  line-height: 1.6;
}

.terminal-body {
  background: #090d16;
  padding: 1rem;
  overflow-y: auto;
}

.terminal-pre {
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
  font-size: 13px;
  color: #34d399;
  margin: 0;
  line-height: 1.5;
  white-space: pre-wrap;
}

.student-live-cursor {
  position: absolute;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  transition: all 0.1s linear;
  z-index: 1000;
}

.cursor-svg {
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
}

.cursor-label {
  background: #22c55e;
  color: white;
  padding: 2px 8px;
  border-radius: 4px;
  border-top-left-radius: 0;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  margin-top: -2px;
  margin-left: 12px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

@keyframes pulse {
  0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
  70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(239, 68, 68, 0); }
  100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
}
</style>
