<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useWatchStore } from '@/stores/watch';
import { useLessonStore } from '@/stores/lesson';
import { useAuthStore } from '@/stores/auth';
import { useI18n } from '@/composables/useI18n';
import { api } from '@/api';
import { socket } from '@/socket';
import BaseButton from '@/components/ui/BaseButton.vue';
import ProgressBar from '@/components/ui/ProgressBar.vue';
import TeacherCursor from '@/components/TeacherCursor.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import { Play, HelpCircle, ArrowLeft, ArrowRight, Eye, Sparkles } from '@lucide/vue';


const router = useRouter();
const route = useRoute();
const watchStore = useWatchStore();
const lessonStore = useLessonStore();
const authStore = useAuthStore();
const { t } = useI18n();
const currentRole = computed(() => authStore.user?.role?.toString().toUpperCase());

const partData = ref<any>(null);
const currentStepIndex = ref(0);
const currentStep = computed(() => partData.value?.steps?.[currentStepIndex.value]);
type SandboxLanguage = 'javascript' | 'python';
type PartAccessStatus = 'locked' | 'pending_unlock' | 'not_started' | 'in_progress' | 'completed';
const attempts = ref(1);

const progressPct = computed(() => {
  if (!partData.value?.steps?.length) return 0;
  return Math.round(((currentStepIndex.value + 1) / partData.value.steps.length) * 100);
});

const codeInput = ref(`// Loading...`);
const consoleOutput = ref<string>('');
const isSubmitting = ref(false);
const isPersistingProgress = ref(false);
const isCompleted = ref(false);
const isCompletionModalOpen = ref(false);
const isStudentLiveConnected = ref(false);
const liveGroupId = ref<string | null>(null);
const persistedStepIds = new Set<string>();

const isAiLoading = ref(false);
const aiHint = ref<string | null>(null);

const parsedExercise = computed(() => {
  if (!currentStep.value?.exerciseJson) return {};
  try {
    return JSON.parse(currentStep.value.exerciseJson);
  } catch {
    return {};
  }
});

const activeLanguage = computed<SandboxLanguage>(() => {
  const language = parsedExercise.value?.language;
  if (language === 'python' || language === 'javascript') return language;

  const code = codeInput.value;
  if (code.includes('console.log') || code.includes('const ') || code.includes('let ')) return 'javascript';
  if (String(route.params.partId || '').includes('_web_')) return 'javascript';
  if (String(route.params.partId || '').includes('_python_')) return 'python';
  return 'javascript';
});

const courseId = computed(() => {
  return partData.value?.theme?.courseId || (String(route.params.partId || '').includes('_web_') ? 'c_web' : 'c_python');
});

const isLastStep = computed(() => {
  if (!partData.value?.steps?.length) return false;
  return currentStepIndex.value === partData.value.steps.length - 1;
});

const parseStepContent = (step: any) => {
  if (!step?.contentJson) return {};
  try {
    return JSON.parse(step.contentJson);
  } catch {
    return {};
  }
};

const stepHasRunnableCode = (step: any) => {
  const content = parseStepContent(step);
  if (content.code) return true;

  if (step?.exerciseJson) {
    try {
      const exercise = JSON.parse(step.exerciseJson);
      return Boolean(exercise.starterCode);
    } catch {
      return false;
    }
  }

  return false;
};

const isAutoCompletedStep = (step: any) => {
  if (!step) return false;
  if ((step.type === 'EXPLANATION' || step.type === 'EXAMPLE') && stepHasRunnableCode(step)) {
    return false;
  }
  return step.type === 'EXPLANATION' || step.type === 'EXAMPLE';
};

const markPartInProgress = async (partId: string) => {
  if (currentRole.value !== 'STUDENT' || !authStore.user) return;

  try {
    await api.post(`/courses/progress/${partId}`, {
      userId: authStore.user.id,
      status: 'IN_PROGRESS'
    });
  } catch (error) {
    console.error('Failed to mark part in progress', error);
  }
};

const getPartAccessStatus = async (loadedCourseId: string, partId: string): Promise<PartAccessStatus> => {
  if (currentRole.value !== 'STUDENT' || !authStore.user) return 'not_started';

  const response = await api.get(`/courses/${loadedCourseId}/progress/${authStore.user.id}`);
  return response.data?.[partId] || 'locked';
};

const redirectFromLockedPart = (loadedCourseId: string, partId: string, status: PartAccessStatus) => {
  router.replace({
    path: `/student/course/${loadedCourseId}`,
    query: status === 'locked' ? { unlockPart: partId } : {}
  });
};

const fetchStudentLiveContext = async (partId: string) => {
  if (currentRole.value !== 'STUDENT') return null;

  try {
    const response = await api.get(`/lessons/student-context/${partId}`);
    liveGroupId.value = response.data.group.id;
    return response.data;
  } catch (error) {
    console.error('Failed to load student live lesson context', error);
    liveGroupId.value = null;
    return null;
  }
};

const connectStudentLivePart = (partId: string, groupId: string) => {
  const mountedUser = authStore.user;
  if (currentRole.value === 'STUDENT' && mountedUser) {
    isStudentLiveConnected.value = true;
    lessonStore.emitStudentStatus(
      mountedUser,
      'active',
      undefined,
      partId,
      currentStepIndex.value + 1,
      attempts.value,
      groupId
    );
    watchStore.joinWatchRoom(mountedUser.id);
    socket.on('help:resolved', () => {
      if (authStore.user) {
        lessonStore.emitStudentStatus(
          authStore.user,
          'active',
          undefined,
          partId,
          currentStepIndex.value + 1,
          attempts.value,
          groupId
        );
      }
    });
  }
};

onMounted(async () => {
  window.addEventListener('mousemove', handleMouseMove);
  
  try {
    const partId = route.params.partId || 'p_python_objects';
    const res = await api.get(`/courses/parts/${partId}`);
    partData.value = res.data;
    const loadedCourseId = res.data.theme?.courseId || courseId.value;
    const partAccessStatus = await getPartAccessStatus(loadedCourseId, String(partId));

    if (partAccessStatus === 'locked' || partAccessStatus === 'pending_unlock') {
      redirectFromLockedPart(loadedCourseId, String(partId), partAccessStatus);
      return;
    }

    await markPartInProgress(String(partId));
    const liveContext = await fetchStudentLiveContext(String(partId));
    if (liveContext?.group?.id) {
      connectStudentLivePart(String(partId), liveContext.group.id);
    }

    const firstStep = res.data.steps?.[currentStepIndex.value];
    if (firstStep) {
      isCompleted.value = isAutoCompletedStep(firstStep);
      if (firstStep.exerciseJson) {
        const exercise = JSON.parse(firstStep.exerciseJson);
        loadDraftOrStarter(firstStep.id, exercise.starterCode || '');
      } else {
        try {
          const content = JSON.parse(firstStep.contentJson || '{}');
          codeInput.value = content.code || '';
        } catch {
          codeInput.value = '';
        }
      }
    }
  } catch (e) {
    console.error('Failed to load part', e);
  }
});


const runCode = async () => {
  try {
    const res = await api.post('/sandbox/run', { code: codeInput.value, language: activeLanguage.value });
    consoleOutput.value = `> run \n${res.data.stdout}\n${res.data.stderr}`;
    if (currentStep.value?.type === 'EXPLANATION' || currentStep.value?.type === 'EXAMPLE') {
      isCompleted.value = true;
    }
  } catch (e: any) {
    consoleOutput.value = `> error \n${e.message}`;
  }
};

const submitCode = async () => {
  isSubmitting.value = true;
  try {
    if (authStore.user && currentStep.value) {
      const submitRes = await api.post(`/courses/${partData.value.id}/steps/${currentStep.value.id}/submit`, {
        userId: authStore.user.id,
        code: codeInput.value,
        language: activeLanguage.value
      });

      consoleOutput.value = `> submit \n${submitRes.data.result || ''}\n${submitRes.data.feedback || ''}`;
      isCompleted.value = Boolean(submitRes.data.isCorrect);
      if (submitRes.data.isCorrect) {
        persistedStepIds.add(currentStep.value.id);
      } else {
        attempts.value++;
      }
    }
  } catch (e: any) {
    consoleOutput.value = `> error \n${e.message}`;
  } finally {
    isSubmitting.value = false;
  }
};

const isHelpModalOpen = ref(false);
const studentHelpMessage = ref('');
const isSubmittingHelp = ref(false);

const openHelpModal = () => {
  studentHelpMessage.value = '';
  isHelpModalOpen.value = true;
};

const submitHelpRequest = async () => {
  if (!studentHelpMessage.value.trim() || !authStore.user) return;
  isSubmittingHelp.value = true;
  try {
    const partId = route.params.partId as string || 'p_python_objects';
    const stepId = currentStep.value?.id;
    
    await api.post('/help/create', {
      partId,
      stepId,
      message: studentHelpMessage.value
    });

    if (liveGroupId.value) {
      lessonStore.studentRequestHelp(
        authStore.user.id,
        studentHelpMessage.value,
        authStore.user.name,
        partId,
        currentStepIndex.value + 1,
        attempts.value,
        liveGroupId.value
      );
    }

    isHelpModalOpen.value = false;
    consoleOutput.value = `> terminal \n🆘 Запит допомоги надіслано вчителю!\nПовідомлення: "${studentHelpMessage.value}"`;
  } catch (error) {
    console.error('Failed to submit help request', error);
  } finally {
    isSubmittingHelp.value = false;
  }
};

const askAiHelp = async () => {
  isAiLoading.value = true;
  aiHint.value = null;
  try {
    const res = await api.post('/prompts/diagnose', {
      code: codeInput.value,
      language: activeLanguage.value,
      taskDescription: currentStep.value?.contentJson || "Допоможи мені"
    });
    aiHint.value = res.data.feedback;
  } catch (error) {
    console.error(error);
    aiHint.value = "Вибачте, ШІ наразі недоступний.";
  } finally {
    isAiLoading.value = false;
  }
};

const loadDraftOrStarter = (stepId: string, starterCode: string) => {
  const draft = localStorage.getItem(`draft_${stepId}`);
  if (draft) {
    codeInput.value = draft;
  } else {
    codeInput.value = starterCode;
  }
};

const selectedOption = ref<string | null>(null);

const selectOption = (opt: string) => {
  selectedOption.value = opt;
  const answer = parsedContent.value?.answer;
  if (opt === answer) {
    isCompleted.value = true;
    consoleOutput.value = `> checkpoint \nВідповідь "${opt}" є ПРАВИЛЬНОЮ!\n✅ Відмінно! Натисніть "Наступний крок", щоб продовжити.`;
  } else {
    isCompleted.value = false;
    attempts.value++;
    consoleOutput.value = `> checkpoint \nВідповідь "${opt}" є НЕПРАВИЛЬНОЮ!\n❌ Спробуй ще.`;
  }
};

const persistCurrentStepCompletion = async () => {
  if (!authStore.user || !currentStep.value || !partData.value || !isCompleted.value) return false;
  if (persistedStepIds.has(currentStep.value.id)) return true;

  isPersistingProgress.value = true;
  try {
    const payload: Record<string, unknown> = {
      userId: authStore.user.id
    };

    if (currentStep.value.type === 'CHECKPOINT') {
      payload.selectedAnswer = selectedOption.value;
    } else {
      payload.code = codeInput.value;
      payload.language = activeLanguage.value;
      payload.isCorrect = true;
      payload.result = consoleOutput.value || 'Крок виконано.';
    }

    const response = await api.post(`/courses/${partData.value.id}/steps/${currentStep.value.id}/submit`, payload);
    if (!response.data.isCorrect) {
      isCompleted.value = false;
      consoleOutput.value = `> progress \n${response.data.feedback || 'Потрібно завершити крок перед переходом далі.'}`;
      return false;
    }

    persistedStepIds.add(currentStep.value.id);
    return true;
  } catch (error: any) {
    consoleOutput.value = `> progress error \n${error.message || 'Не вдалося зберегти прогрес.'}`;
    return false;
  } finally {
    isPersistingProgress.value = false;
  }
};

const nextStep = async () => {
  const saved = await persistCurrentStepCompletion();
  if (!saved) return;

  if (currentStepIndex.value < partData.value.steps.length - 1) {
    currentStepIndex.value++;
    attempts.value = 1;
    selectedOption.value = null;
    isCompleted.value = false;
    consoleOutput.value = '';
  } else {
    isCompletionModalOpen.value = true;
  }
};

const returnToCourse = () => {
  router.push(`/student/course/${courseId.value}`);
};

const handleMouseMove = (e: MouseEvent) => {
  const studentUser = authStore.user;
  if (currentRole.value === 'STUDENT' && studentUser) {
    const relativeX = e.clientX / window.innerWidth;
    const relativeY = e.clientY / window.innerHeight;
    socket.emit('student:cursorMove', {
      studentId: studentUser.id,
      x: relativeX,
      y: relativeY,
      name: studentUser.name
    });
  }
};

watch(codeInput, (newVal) => {
  if (currentStep.value) {
    localStorage.setItem(`draft_${currentStep.value.id}`, newVal);
  }
});

watch(currentStepIndex, (newIdx) => {
  selectedOption.value = null;
  const step = partData.value?.steps?.[newIdx];
  if (step) {
    isCompleted.value = isAutoCompletedStep(step);
    if (step.exerciseJson) {
      try {
        const exercise = JSON.parse(step.exerciseJson);
        loadDraftOrStarter(step.id, exercise.starterCode || '');
      } catch (e) {
        codeInput.value = '';
      }
    } else {
      try {
        const content = JSON.parse(step.contentJson || '{}');
        codeInput.value = content.code || '';
      } catch (e) {
        codeInput.value = '';
      }
    }
  }
});

watch([codeInput, consoleOutput, currentStepIndex], () => {
  const studentUser = authStore.user;
  if (currentRole.value === 'STUDENT' && studentUser && liveGroupId.value) {
    const partId = route.params.partId as string || 'p_python_objects';
    lessonStore.emitStudentStatus(
      studentUser,
      'active',
      undefined,
      partId,
      currentStepIndex.value + 1,
      attempts.value,
      liveGroupId.value
    );
    socket.emit('student:workspaceUpdate', {
      studentId: studentUser.id,
      code: codeInput.value,
      consoleOutput: consoleOutput.value,
      currentStepIndex: currentStepIndex.value,
      attempts: attempts.value
    });
  }
}, { deep: true });

const lineNumbers = computed(() => {
  const lines = codeInput.value.split('\n').length;
  return Array.from({ length: Math.max(lines, 1) }, (_, i) => i + 1);
});

const handleTab = (e: KeyboardEvent) => {
  e.preventDefault();
  const target = e.target as HTMLTextAreaElement;
  const start = target.selectionStart;
  const end = target.selectionEnd;
  const value = target.value;
  codeInput.value = value.substring(0, start) + "  " + value.substring(end);
  nextTick(() => {
    target.selectionStart = target.selectionEnd = start + 2;
  });
};

const parsedContent = computed(() => {
  return parseStepContent(currentStep.value);
});

onUnmounted(() => {
  window.removeEventListener('mousemove', handleMouseMove);
  if (currentRole.value === 'STUDENT' && isStudentLiveConnected.value && liveGroupId.value) {
    const partId = route.params.partId as string || 'p_python_objects';
    lessonStore.emitStudentStatus(
      authStore.user,
      'idle',
      undefined,
      partId,
      currentStepIndex.value + 1,
      attempts.value,
      liveGroupId.value
    );
  }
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
        <button class="btn-icon btn-ghost" @click="router.push(`/student/course/${courseId}`)">
          <ArrowLeft :size="20" />
        </button>
        <div>
          <div class="text-xs text-muted">{{ partData?.theme?.course?.title || 'Курс' }} > {{ partData?.title || 'Завантаження...' }}</div>
          <div class="font-bold">Крок {{ currentStepIndex + 1 }}</div>
        </div>
      </div>
      
      <!-- Step dots -->
      <div class="flex items-center gap-xs" v-if="partData">
        <div 
          v-for="(step, idx) in partData.steps" 
          :key="step.id"
          class="step-dot" 
          :class="{ 'completed': idx < currentStepIndex, 'active': idx === currentStepIndex }"
          :title="`Крок ${idx + 1}`"
        ></div>
      </div>
    </header>

    <!-- Main Workspace -->
    <div class="workspace">
      
      <!-- Left Panel: Content -->
      <div class="panel content-panel">
        <h1 class="mb-md">{{ partData?.title }}</h1>
        
        <p v-if="parsedContent.text" class="text-secondary mb-md">
          {{ parsedContent.text }}
        </p>

        <div v-if="parsedContent.code" class="code-block mb-md">
          <div class="code-label code-label--idea">Приклад</div>
          <pre><code>{{ parsedContent.code }}</code></pre>
        </div>
        
        <div v-if="parsedContent.question" class="card card--glow mb-md">
          <h4 class="mb-sm flex items-center gap-sm">
            <HelpCircle :size="16" class="text-accent" /> 
            Перевір себе
          </h4>
          <p class="text-sm text-secondary mb-sm">{{ parsedContent.question }}</p>
          <div class="flex gap-sm">
            <button 
              v-for="opt in parsedContent.options" 
              :key="opt"
              class="btn btn-sm"
              :class="{ 'btn-primary': selectedOption === opt, 'btn-ghost': selectedOption !== opt }"
              @click="selectOption(opt)"
            >
              {{ opt }}
            </button>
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
          
          <div class="code-editor-body flex-1 flex" style="display:flex;">
            <div class="line-numbers-col font-mono text-muted text-xs select-none">
              <div v-for="num in lineNumbers" :key="num" class="line-number">{{ num }}</div>
            </div>
            <textarea v-model="codeInput" spellcheck="false" class="editor-textarea flex-1" @keydown.tab="handleTab"></textarea>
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
      <div class="flex-1 flex gap-sm">
        <BaseButton data-testid="open-help-modal-button" variant="ghost" size="sm" @click="openHelpModal">
          <HelpCircle :size="16" /> Потрібна допомога
        </BaseButton>
        <BaseButton variant="secondary" size="sm" @click="askAiHelp" :isLoading="isAiLoading">
          <Sparkles :size="16" class="text-accent" /> AI Підказка
        </BaseButton>
      </div>

      <div class="flex-2 text-center px-lg">
        <div class="flex-between mb-xs">
          <span class="text-xs text-muted">Крок {{ currentStepIndex + 1 }} з {{ partData?.steps?.length || 0 }}</span>
          <span class="text-xs text-muted">Спроба {{ attempts }}</span>
        </div>
        <ProgressBar :progress="progressPct" size="sm" />
      </div>

      <div class="flex-1 flex justify-end gap-sm">
        <BaseButton v-if="!isCompleted" variant="secondary" @click="runCode">
          <Play :size="16" /> Запустити
        </BaseButton>
        <BaseButton v-if="!isCompleted" variant="primary" :isLoading="isSubmitting" @click="submitCode">
          Відправити
        </BaseButton>
        <BaseButton v-if="isCompleted" variant="success" :isLoading="isPersistingProgress" @click="nextStep">
          {{ isLastStep ? t('learning.finishPart') : t('learning.next') }} <ArrowRight :size="16" />
        </BaseButton>
      </div>
    </footer>

    <!-- Absolute Live Cursor Overlay -->
    <TeacherCursor v-if="watchStore.isTeacherWatching" />

    <!-- AI Hint Modal -->
    <BaseModal 
      :isOpen="!!aiHint" 
      title="Підказка від ШІ" 
      @close="aiHint = null"
    >
      <div class="ai-hint-content" v-html="aiHint?.replace(/\n/g, '<br>')"></div>
      
      <template #footer>
        <BaseButton variant="primary" @click="aiHint = null">Зрозуміло</BaseButton>
      </template>
    </BaseModal>

    <!-- Student Help Request Modal -->
    <BaseModal 
      :isOpen="isHelpModalOpen" 
      title="Потрібна допомога?" 
      @close="isHelpModalOpen = false"
    >
      <div style="margin-bottom: 1.25rem;">
        <p class="text-secondary text-sm mb-sm">Опишіть вчителю, з якими саме труднощами ви зіткнулися на цьому кроці:</p>
        <textarea 
          v-model="studentHelpMessage" 
          data-testid="student-help-message"
          placeholder="Що саме не зрозуміло? Наприклад: не знаю, куди поставити кому в об'єкті..." 
          rows="4" 
          class="input-base text-sm w-full"
          style="background: rgba(0, 0, 0, 0.3); border: 1px solid var(--border); color: var(--text); padding: 0.60rem; border-radius: var(--radius-sm); outline: none; width: 100%; resize: none; box-sizing: border-box;"
        ></textarea>
      </div>
      
      <template #footer>
        <BaseButton variant="ghost" @click="isHelpModalOpen = false">Скасувати</BaseButton>
        <BaseButton
          data-testid="send-help-request-button"
          variant="primary"
          :isLoading="isSubmittingHelp"
          @click="submitHelpRequest"
        >
          Відправити запит
        </BaseButton>
      </template>
    </BaseModal>

    <BaseModal
      :isOpen="isCompletionModalOpen"
      :title="t('learning.partCompletedTitle')"
      @close="returnToCourse"
    >
      <p class="text-secondary mb-md">
        {{ t('learning.partCompletedBody') }}
      </p>

      <template #footer>
        <BaseButton variant="primary" @click="returnToCourse">
          {{ t('learning.backToCourse') }}
        </BaseButton>
      </template>
    </BaseModal>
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

.ai-hint-content {
  line-height: 1.6;
  color: var(--text-bright);
}
.ai-hint-content code {
  background: var(--bg-primary);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  color: var(--accent);
  font-family: monospace;
}

.line-numbers-col {
  width: 35px;
  background: rgba(15, 23, 42, 0.4);
  border-right: 1px solid var(--border);
  padding: 1rem 0;
  text-align: right;
  padding-right: 8px;
  box-sizing: border-box;
  font-family: monospace;
}

.line-number {
  line-height: 1.6;
  height: 22.4px;
  color: var(--text-muted);
}

.editor-textarea {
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
  tab-size: 4;
}
</style>
