<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useWatchStore } from '@/stores/watch';
import { useLessonStore } from '@/stores/lesson';
import { useAuthStore } from '@/stores/auth';
import BaseButton from '@/components/ui/BaseButton.vue';
import ProgressBar from '@/components/ui/ProgressBar.vue';
import TeacherCursor from '@/components/TeacherCursor.vue';
import { Play, HelpCircle, ArrowLeft, ArrowRight, Eye } from '@lucide/vue';

const router = useRouter();
const watchStore = useWatchStore();
const lessonStore = useLessonStore();
const authStore = useAuthStore();

const codeInput = ref(`// Створіть об'єкт dog з полями:\n// name, age, breed (порода)\n\nconst dog = {\n  \n};`);
const consoleOutput = ref<string>('');
const isSubmitting = ref(false);
const isCompleted = ref(false);

const runCode = () => {
  // Mocking code execution
  consoleOutput.value = "> run \n// No console.log output";
};

const submitCode = () => {
  isSubmitting.value = true;
  setTimeout(() => {
    isSubmitting.value = false;
    isCompleted.value = true;
    consoleOutput.value = "> run \n✅ Тести пройдено: 3/3\nВідмінно! Об'єкт створено правильно.";
  }, 1000);
};

const requestHelp = () => {
  if (authStore.user) {
    lessonStore.studentRequestHelp(authStore.user.id, "Я не розумію як додати властивість age.");
    alert("Запит про допомогу надіслано вчителю.");
  }
};

const nextStep = () => {
  router.push('/student/course/python');
};

// Simulate student sending mouse movements to teacher (if teacher is watching)
const handleMouseMove = (_e: MouseEvent) => {
  // We don't need to send it if we are the student here, 
  // but if we were testing the full duplex, we'd emit it.
};

onMounted(() => {
  window.addEventListener('mousemove', handleMouseMove);
});

onUnmounted(() => {
  window.removeEventListener('mousemove', handleMouseMove);
});
</script>

<template>
  <div class="learning-layout">
    <!-- Watch Banner (Shown when teacher is observing) -->
    <div v-if="watchStore.isTeacherWatching" class="watch-banner">
      <Eye :size="16" />
      <span>Інна (Вчитель) переглядає вашу сторінку</span>
    </div>

    <!-- Top Navigation Bar -->
    <header class="learning-header">
      <div class="flex items-center gap-md">
        <button class="btn-icon btn-ghost" @click="router.push('/student/course/python')">
          <ArrowLeft :size="20" />
        </button>
        <div>
          <div class="text-xs text-muted">Python > Тема 2: Об'єкти</div>
          <div class="font-bold">Частина 1: Створення об'єкта</div>
        </div>
      </div>
      
      <!-- Step dots -->
      <div class="flex items-center gap-xs">
        <div class="step-dot completed" title="Крок 1"></div>
        <div class="step-dot completed" title="Крок 2"></div>
        <div class="step-dot active" title="Крок 3"></div>
        <div class="step-dot" title="Крок 4"></div>
        <div class="step-dot" title="Крок 5"></div>
      </div>
    </header>

    <!-- Main Workspace -->
    <div class="workspace">
      
      <!-- Left Panel: Content -->
      <div class="panel content-panel">
        <h1 class="mb-md">Створення простого об'єкта</h1>
        
        <p class="text-secondary mb-md">
          Уяви, що об'єкт — це коробка, у якій лежать різні речі з підписами. Замість того, щоб створювати багато окремих змінних, ми об'єднуємо їх у єдину структуру.
        </p>

        <div class="code-block mb-md">
          <div class="code-label code-label--idea">Приклад</div>
          <pre><code>const cat = {
  name: "Барсік",
  age: 3,
  color: "рудий"
};

console.log(cat.name); // Виведе: Барсік</code></pre>
        </div>
        
        <div class="card card--glow mb-md">
          <h4 class="mb-sm flex items-center gap-sm">
            <HelpCircle :size="16" class="text-accent" /> 
            Перевір себе
          </h4>
          <p class="text-sm text-secondary mb-sm">Що виведе <code>console.log(cat.age)</code> з прикладу вище?</p>
          <div class="flex gap-sm">
            <button class="btn btn-secondary btn-sm">3</button>
            <button class="btn btn-ghost btn-sm">"рудий"</button>
            <button class="btn btn-ghost btn-sm">Помилка</button>
          </div>
        </div>
      </div>

      <!-- Right Panel: Practice -->
      <div class="panel practice-panel">
        
        <!-- Editor -->
        <div class="code-editor flex-col h-full">
          <div class="code-editor-header">
            <div class="code-editor-dots">
              <span></span><span></span><span></span>
            </div>
            <span class="text-xs text-muted">script.js</span>
          </div>
          
          <div class="code-editor-body flex-1">
            <textarea v-model="codeInput" spellcheck="false"></textarea>
          </div>

          <!-- Console Output -->
          <div class="output-panel">
            <pre :class="{ 'output-success': isCompleted }">{{ consoleOutput || '> Terminal ready...' }}</pre>
          </div>
        </div>

      </div>
    </div>

    <!-- Bottom Action Bar -->
    <footer class="learning-footer">
      <div class="flex-1">
        <BaseButton variant="ghost" size="sm" @click="requestHelp">
          <HelpCircle :size="16" /> Потрібна допомога
        </BaseButton>
      </div>

      <div class="flex-2 text-center px-lg">
        <div class="flex-between mb-xs">
          <span class="text-xs text-muted">Крок 3 з 5</span>
          <span class="text-xs text-muted">Спроба 1</span>
        </div>
        <ProgressBar :progress="60" size="sm" />
      </div>

      <div class="flex-1 flex justify-end gap-sm">
        <BaseButton v-if="!isCompleted" variant="secondary" @click="runCode">
          <Play :size="16" /> Запустити
        </BaseButton>
        <BaseButton v-if="!isCompleted" variant="primary" :isLoading="isSubmitting" @click="submitCode">
          Відправити
        </BaseButton>
        <BaseButton v-if="isCompleted" variant="success" @click="nextStep">
          Наступний крок <ArrowRight :size="16" />
        </BaseButton>
      </div>
    </footer>

    <!-- Absolute Live Cursor Overlay -->
    <TeacherCursor v-if="watchStore.isTeacherWatching" />
  </div>
</template>

<style scoped>
.learning-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--bg-primary);
  overflow: hidden;
}

.watch-banner {
  background: #f97316;
  color: white;
  padding: 4px 16px;
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  z-index: 1000;
}

.learning-header {
  height: 60px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.5rem;
  background: rgba(12, 18, 32, 0.5);
}

.step-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--border-hover);
  transition: all var(--transition);
}

.step-dot.completed {
  background: var(--success);
}

.step-dot.active {
  background: var(--accent);
  box-shadow: 0 0 10px var(--accent-glow);
  transform: scale(1.2);
}

.workspace {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.panel {
  flex: 1;
  overflow-y: auto;
  padding: 2rem;
}

.content-panel {
  border-right: 1px solid var(--border);
}

.practice-panel {
  display: flex;
  flex-direction: column;
  background: var(--bg-secondary);
}

.learning-footer {
  height: 80px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2rem;
  background: var(--bg-primary);
  z-index: 10;
}

.flex-1 { flex: 1; }
.flex-2 { flex: 2; }
.px-lg { padding-left: 1.5rem; padding-right: 1.5rem; }
.h-full { height: 100%; }
</style>
