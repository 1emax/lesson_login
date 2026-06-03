<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useLessonStore, type StudentStatus } from '@/stores/lesson';
import { api } from '@/api';
import { socket } from '@/socket';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import { Eye } from '@lucide/vue';

interface LessonSummary {
  id: string;
  active: boolean;
  durationMinutes: number;
  group: {
    id: string;
    name: string;
    courseId: string | null;
    courseTitle: string;
    courseIcon: string;
  } | null;
  lesson: {
    topic: string;
    partTitle: string;
    studentsCount: number;
    activeCount: number;
    passRate: number;
  };
  stateCounts: {
    active: number;
    stuck: number;
    idle: number;
    help: number;
  };
  errorPatterns: Array<{ label: string; count: number }>;
  strugglingStudents: Array<{
    id: string;
    name: string;
    avatarInitials?: string | null;
    concept: string;
    reason: string;
  }>;
  recommendations: string[];
}

const lessonStore = useLessonStore();
const router = useRouter();
const route = useRoute();

const openRequests = ref<any[]>([]);
const teacherReplies = ref<Record<string, string>>({});
const isRepairModalOpen = ref(false);
const selectedRepairSkill = ref('');
const isSummaryModalOpen = ref(false);
const isLoadingSummary = ref(false);
const isEndingLesson = ref(false);
const summaryError = ref('');
const lessonSummary = ref<LessonSummary | null>(null);
const groupId = computed(() => String(route.params.groupId || 'g_python_a'));
const lessonTitle = computed(() => {
  if (lessonStore.currentGroupName) {
    if (lessonStore.currentCourseLabel && !lessonStore.currentGroupName.includes(lessonStore.currentCourseLabel)) {
      return `${lessonStore.currentCourseLabel} — ${lessonStore.currentGroupName}`;
    }
    return lessonStore.currentGroupName;
  }
  return '🐍 Python — Група А';
});

const fetchOpenRequests = async () => {
  try {
    const res = await api.get('/help/open');
    openRequests.value = res.data;
  } catch (error) {
    console.error('Failed to load open help requests', error);
  }
};

const submitAnswer = async (requestId: string, studentId: string) => {
  const responseText = teacherReplies.value[requestId];
  if (!responseText || !responseText.trim()) return;
  
  try {
    await lessonStore.teacherResolveHelp(studentId, requestId, responseText);
    teacherReplies.value[requestId] = '';
    await fetchOpenRequests();
  } catch (error) {
    console.error('Failed to submit answer', error);
  }
};

const loadLessonSummary = async () => {
  if (!lessonStore.currentSessionId) return;
  isLoadingSummary.value = true;
  summaryError.value = '';

  try {
    const response = await api.get(`/lessons/${lessonStore.currentSessionId}/summary`);
    lessonSummary.value = response.data;
  } catch (error) {
    console.error('Failed to load lesson summary', error);
    summaryError.value = 'Не вдалося зібрати підсумок уроку.';
  } finally {
    isLoadingSummary.value = false;
  }
};

const openLessonSummary = async () => {
  isSummaryModalOpen.value = true;
  await loadLessonSummary();
};

const finishLesson = async () => {
  if (!lessonStore.currentSessionId) return;
  isEndingLesson.value = true;
  summaryError.value = '';

  try {
    const response = await api.post(`/lessons/end/${lessonStore.currentSessionId}`);
    lessonSummary.value = response.data;
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  } catch (error) {
    console.error('Failed to end lesson', error);
    summaryError.value = 'Не вдалося завершити урок. Спробуйте ще раз.';
  } finally {
    isEndingLesson.value = false;
  }
};

const goToHomeworkDraft = () => {
  router.push({ path: '/teacher/homework', query: { groupId: groupId.value } });
};

const students = computed(() => {
  const openHelpByUser = new Map(openRequests.value.map(request => [request.userId, request]));
  const list = lessonStore.activeStudents.map(student => {
    const helpRequest = openHelpByUser.get(student.id);
    if (!helpRequest) return student;

    return {
      ...student,
      status: 'help_requested' as StudentStatus,
      helpMessage: helpRequest.message || student.helpMessage,
      lastActive: new Date(helpRequest.createdAt || Date.now()).getTime()
    };
  });

  openRequests.value.forEach(request => {
    if (!request.user || list.some(student => student.id === request.userId)) return;

    list.push({
      id: request.userId,
      name: request.user.name,
      avatarInitials: request.user.avatarInitials || request.user.name.slice(0, 2).toUpperCase(),
      partId: request.partId || 'p_python_objects',
      stepIndex: 1,
      status: 'help_requested',
      lastActive: new Date(request.createdAt || Date.now()).getTime(),
      helpMessage: request.message,
      attempts: 1
    });
  });

  // Sort by urgency: help_requested first, then stuck, then active, then idle
  return list.sort((a, b) => {
    const scores: Record<StudentStatus, number> = { 'help_requested': 4, 'stuck': 3, 'active': 2, 'idle': 1 };
    const scoreA = scores[a.status] || 0;
    const scoreB = scores[b.status] || 0;
    return scoreB - scoreA;
  });
});

// Dynamic stat aggregates
const stats = computed(() => {
  let active = 0;
  let stuck = 0;
  let idle = 0;
  let help = 0;
  
  students.value.forEach(s => {
    if (s.status === 'help_requested') help++;
    else if (s.status === 'stuck') stuck++;
    else if (s.status === 'idle') idle++;
    else active++;
  });
  
  return { active, stuck, idle, help, total: students.value.length };
});

const errorPatterns = computed(() => {
  const counts = new Map<string, number>();

  students.value.forEach(student => {
    if (student.status !== 'help_requested' && student.status !== 'stuck') return;
    const message = (student.helpMessage || '').toLowerCase();
    let label = 'потрібна індивідуальна перевірка';

    if (message.includes('ком')) label = "пропущена кома в об'єкті";
    else if (message.includes('undefined') || message.includes('змінн')) label = 'undefined variable';
    else if (message.includes('function') || message.includes('функц')) label = 'функція не викликана';

    counts.set(label, (counts.get(label) || 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
});

// Ticking Timer
const timerSeconds = ref(0);
const timerDisplay = computed(() => {
  const h = String(Math.floor(timerSeconds.value / 3600)).padStart(2, '0');
  const m = String(Math.floor((timerSeconds.value % 3600) / 60)).padStart(2, '0');
  const s = String(timerSeconds.value % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
});

let timerInterval: any = null;
const startTimer = () => {
  if (lessonStore.currentStartedAt) {
    const startedAt = new Date(lessonStore.currentStartedAt).getTime();
    timerSeconds.value = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
  }
  timerInterval = setInterval(() => {
    timerSeconds.value++;
  }, 1000);
};

// Stop & Repair Command
const launchRepair = () => {
  if (!selectedRepairSkill.value) return;
  socket.emit('teacher:launchRepair', {
    groupId: groupId.value,
    skill: selectedRepairSkill.value
  });
  isRepairModalOpen.value = false;
  alert(`🚀 Ремонтний раунд для навички "${selectedRepairSkill.value}" успішно запущено для всієї групи!`);
};

const watchStudent = (studentId: string, studentName: string) => {
  router.push({ path: `/teacher/watch/${studentId}`, query: { name: studentName } });
};

onMounted(async () => {
  await lessonStore.teacherJoinGroup(groupId.value);
  await fetchOpenRequests();
  startTimer();

  socket.on('group:studentStatus', () => {
    fetchOpenRequests();
  });
});

onUnmounted(() => {
  if (timerInterval) clearInterval(timerInterval);
});
</script>

<template>
  <div class="learning-layout">
    <!-- Topbar Command Center Header -->
    <header class="learning-header lesson-topbar">
      <div class="flex items-center gap-md">
        <BaseButton variant="ghost" size="sm" @click="openLessonSummary">
          ← Завершити
        </BaseButton>
        <span class="text-secondary font-medium">{{ lessonTitle }}</span>
      </div>

      <div class="lesson-timer">
        <span class="live-dot"></span>
        <span>{{ timerDisplay }}</span>
        <span class="live-label">Урок йде</span>
      </div>

      <div class="flex items-center gap-sm">
        <BaseButton variant="secondary" size="sm" class="btn-warning-custom" @click="isRepairModalOpen = true">
          ⚡ Ремонтний раунд
        </BaseButton>
        <BaseButton variant="ghost" size="sm" :isLoading="isLoadingSummary" @click="openLessonSummary">
          📊 Підсумок
        </BaseButton>
      </div>
    </header>

    <!-- Quick Stats Bar -->
    <div class="quick-stats">
      <div class="quick-stat quick-stat--active">🟢 {{ stats.active }} активних</div>
      <div class="quick-stat quick-stat--stuck">🔴 {{ stats.stuck }} застрягли</div>
      <div class="quick-stat quick-stat--idle">⚪ {{ stats.idle }} неактивних</div>
      <div class="quick-stat quick-stat--help">🆘 {{ stats.help }} запит допомоги</div>
    </div>

    <!-- Main Command Center Content Grid -->
    <main class="page-content lesson-content flex-1 overflow-y-auto">
      <div class="container-wide">
        <div class="lesson-layout-grid">
          <!-- LEFT: Sorted Student Cards -->
          <div class="students-container">
            <div class="students-grid">
              <BaseCard 
                v-for="student in students" 
                :key="student.id"
                :statusLine="student.status === 'help_requested' ? 'error' : student.status === 'stuck' ? 'warning' : student.status === 'idle' ? undefined : 'success'"
                :glow="student.status === 'help_requested'"
                :class="[
                  'student-card',
                  { 'student-card--help': student.status === 'help_requested' },
                  { 'student-card--stuck': student.status === 'stuck' },
                  { 'student-card--idle': student.status === 'idle' }
                ]"
              >
                <div class="student-card-header">
                  <div class="student-identity">
                    <div 
                      class="avatar avatar-md" 
                      :class="{'pulse-error': student.status === 'help_requested'}"
                      :style="{ background: student.status === 'help_requested' ? 'linear-gradient(135deg, #f87171, #ef4444)' : 'linear-gradient(135deg, var(--accent), #c084fc)' }"
                    >
                      {{ student.avatarInitials }}
                    </div>
                    <span class="student-name text-bright">{{ student.name }}</span>
                  </div>
                  <div class="state-badge-container">
                    <span v-if="student.status === 'help_requested'" class="state-badge state-badge--help">🆘 Потрібна допомога</span>
                    <span v-else-if="student.status === 'stuck'" class="state-badge state-badge--stuck">🔴 Застряг(ла)</span>
                    <span v-else-if="student.status === 'idle'" class="state-badge state-badge--idle">⚪ Неактивний</span>
                    <span v-else class="state-badge state-badge--active">🟢 Активний</span>
                  </div>
                </div>

                <div class="student-location mt-xs text-secondary text-xs">
                  <span>📄 learning-screen</span>
                  <span> • Частина {{ student.partId.split('_').pop() }} • Крок {{ student.stepIndex }}</span>
                </div>

                <div class="student-stats mt-xs flex gap-md text-xs text-muted">
                  <span>⏱ 12 хв на кроці</span>
                  <span>📝 {{ student.attempts }} спроб</span>
                </div>

                <!-- Custom code and error feedback boxes from design -->
                <div v-if="student.status === 'help_requested' && student.helpMessage" class="student-error mt-sm">
                  <span>❌</span>
                  <div>
                    <div class="font-bold text-xs">SyntaxError: Unexpected token</div>
                    <div class="text-secondary text-xs mt-1">"{{ student.helpMessage }}"</div>
                  </div>
                </div>
                <div v-else-if="student.status === 'stuck'" class="student-error mt-sm text-warning" style="background: var(--warning-dim); color: var(--warning); border-color: rgba(245, 158, 11, 0.2);">
                  <span>⚠️</span>
                  <div class="text-xs">Застряг(ла) на кроці. {{ student.attempts }} спроб.</div>
                </div>

                <div class="student-card-actions mt-md flex gap-sm">
                  <BaseButton 
                    size="sm" 
                    :variant="student.status === 'help_requested' ? 'primary' : 'secondary'"
                    @click="watchStudent(student.id, student.name)"
                  >
                    <Eye :size="14" /> Спостерігати
                  </BaseButton>
                </div>
              </BaseCard>
            </div>

            <div v-if="!lessonStore.isLoadingLiveLesson && students.length === 0" class="empty-live-state">
              Учні ще не приєдналися до уроку.
            </div>

            <!-- Error Patterns Summary -->
            <div class="error-patterns mt-xl">
              <h4 class="text-sm font-semibold text-muted mb-sm">📊 Часті помилки зараз</h4>
              <div 
                v-for="(pattern, index) in errorPatterns"
                :key="pattern.label"
                class="error-pattern-item flex items-center gap-md py-xs"
                :class="{ 'border-b border-border': index < errorPatterns.length - 1 }"
              >
                <span class="error-pattern-count">{{ pattern.count }}</span>
                <span class="text-secondary text-sm">{{ pattern.label }}</span>
              </div>
              <div v-if="errorPatterns.length === 0" class="text-secondary text-sm py-xs">
                Поки що немає повторюваних помилок.
              </div>
            </div>
          </div>

          <!-- RIGHT: Real-Time Persistent Help requests column -->
          <aside class="help-panel">
            <h3 class="flex items-center gap-sm text-bright font-bold mb-md">
              🆘 Запити допомоги 
              <span v-if="openRequests.length > 0" class="badge badge-error ml-xs">{{ openRequests.length }}</span>
            </h3>

            <div v-if="openRequests.length === 0" class="text-secondary text-center text-sm p-lg card">
              ✨ Немає активних запитів допомоги.
            </div>

            <div v-else class="flex-col gap-md">
              <div 
                v-for="req in openRequests" 
                :key="req.id" 
                class="help-request p-md border border-border rounded-md bg-opacity-20"
                style="background: rgba(248, 113, 113, 0.03);"
              >
                <div class="help-request-header flex-between mb-sm">
                  <div class="flex items-center gap-sm">
                    <div class="avatar avatar-sm flex-shrink-0" style="background: linear-gradient(135deg, #f87171, #ef4444);">
                      {{ req.user?.name.substring(0, 2).toUpperCase() }}
                    </div>
                    <div>
                      <div class="font-semibold text-sm text-bright">{{ req.user?.name }}</div>
                      <div class="text-xs text-muted">Створення об'єкта • {{ new Date(req.createdAt).toLocaleTimeString('uk-UA', {hour: '2-digit', minute:'2-digit'}) }}</div>
                    </div>
                  </div>
                </div>

                <div class="help-student-msg p-sm rounded-sm text-secondary text-sm mb-md" style="background: var(--bg-input); border-left: 2px solid var(--text-muted);">
                  "{{ req.message }}"
                </div>

                <div class="form-group mb-sm">
                  <textarea 
                    v-model="teacherReplies[req.id]" 
                    data-testid="teacher-help-reply"
                    placeholder="Написати відповідь..." 
                    rows="3" 
                    class="input-base text-sm w-full"
                    style="background: var(--bg-input); border: 1px solid var(--border); color: var(--text); padding: 0.5rem; border-radius: var(--radius-sm); outline: none; width: 100%; resize: none;"
                  ></textarea>
                </div>

                <BaseButton
                  data-testid="send-help-reply-button"
                  block
                  variant="primary"
                  size="sm"
                  @click="submitAnswer(req.id, req.userId)"
                >
                  Відправити відповідь
                </BaseButton>
              </div>
            </div>

          </aside>
        </div>
      </div>
    </main>

    <!-- STOP & REPAIR DIALOG MODAL -->
    <BaseModal 
      :isOpen="isRepairModalOpen" 
      title="⚡ Ремонтний раунд" 
      @close="isRepairModalOpen = false"
    >
      <div class="mb-md">
        <label class="form-label text-sm text-secondary mb-xs block">Виберіть навичку для ремонту</label>
        <select 
          v-model="selectedRepairSkill" 
          class="input-base text-sm w-full"
          style="background: var(--bg-input); border: 1px solid var(--border); color: var(--text); padding: 0.5rem; border-radius: var(--radius-sm); outline: none; width:100%;"
        >
          <option value="">Виберіть навичку...</option>
          <option value="variables">Змінні</option>
          <option value="functions">Виклик функцій</option>
          <option value="objects">Властивості об'єкта</option>
          <option value="commas">Синтаксис коми</option>
        </select>
      </div>

      <div class="card p-md mb-md bg-opacity-20" style="background: rgba(251, 191, 36, 0.05); border: 1px solid rgba(251, 191, 36, 0.1);">
        <div class="flex items-center gap-xs mb-xs text-warning text-sm font-semibold">
          <span>📋</span>
          <span>Що станеться:</span>
        </div>
        <ul class="pl-md text-xs text-secondary" style="list-style-type: disc; line-height: 1.8;">
          <li>Учні отримають 5 мікро-завдань</li>
          <li>Орієнтовний час: 3-5 хвилин</li>
          <li>Ви побачите результати в реальному часі</li>
          <li>Після проходження — повернення до проекту</li>
        </ul>
      </div>

      <div class="banner banner-info text-xs p-sm rounded-sm" style="background: var(--accent-dim); border: 1px solid rgba(129, 140, 248, 0.2); color: var(--accent-bright);">
        <span>💡 Це не покарання — це швидке розблокування. Учні побачать це як «розблокуй наступний крок».</span>
      </div>

      <template #footer>
        <BaseButton variant="ghost" @click="isRepairModalOpen = false">Скасувати</BaseButton>
        <BaseButton variant="primary" style="background: var(--warning); border-color: var(--warning);" @click="launchRepair">
          🚀 Запустити
        </BaseButton>
      </template>
    </BaseModal>

    <BaseModal
      :isOpen="isSummaryModalOpen"
      title="📊 Підсумок уроку"
      maxWidth="760px"
      @close="isSummaryModalOpen = false"
    >
      <div v-if="summaryError" class="banner banner-error mb-md">{{ summaryError }}</div>

      <div v-if="lessonSummary" class="summary-modal">
        <div class="summary-hero">
          <div>
            <div class="text-xs text-muted mb-xs">{{ lessonSummary.group?.courseIcon || '📚' }} {{ lessonSummary.group?.courseTitle || 'Курс' }}</div>
            <h3 class="text-xl text-bright">{{ lessonSummary.group?.name || lessonTitle }}</h3>
            <p class="text-secondary text-sm mt-xs">{{ lessonSummary.lesson.topic }} • {{ lessonSummary.lesson.partTitle }}</p>
          </div>
          <div class="summary-status" :class="{ 'summary-status--closed': !lessonSummary.active }">
            {{ lessonSummary.active ? 'Урок йде' : 'Завершено' }}
          </div>
        </div>

        <div class="summary-stats">
          <div class="summary-stat">
            <span class="summary-stat-value">{{ lessonSummary.durationMinutes }}</span>
            <span class="summary-stat-label">хвилин</span>
          </div>
          <div class="summary-stat">
            <span class="summary-stat-value">{{ lessonSummary.lesson.studentsCount }}</span>
            <span class="summary-stat-label">учнів</span>
          </div>
          <div class="summary-stat">
            <span class="summary-stat-value">{{ lessonSummary.lesson.passRate }}%</span>
            <span class="summary-stat-label">прохідність</span>
          </div>
          <div class="summary-stat">
            <span class="summary-stat-value">{{ lessonSummary.stateCounts.help + lessonSummary.stateCounts.stuck }}</span>
            <span class="summary-stat-label">потребують уваги</span>
          </div>
        </div>

        <div class="summary-grid">
          <section>
            <h4 class="summary-section-title">Стан групи</h4>
            <div class="summary-state-list">
              <div class="quick-stat quick-stat--active">🟢 {{ lessonSummary.stateCounts.active }} активних</div>
              <div class="quick-stat quick-stat--stuck">🔴 {{ lessonSummary.stateCounts.stuck }} застрягли</div>
              <div class="quick-stat quick-stat--idle">⚪ {{ lessonSummary.stateCounts.idle }} неактивних</div>
              <div class="quick-stat quick-stat--help">🆘 {{ lessonSummary.stateCounts.help }} запит допомоги</div>
            </div>
          </section>

          <section>
            <h4 class="summary-section-title">Типові помилки</h4>
            <div v-if="lessonSummary.errorPatterns.length > 0" class="summary-list">
              <div v-for="pattern in lessonSummary.errorPatterns" :key="pattern.label" class="summary-row">
                <span class="error-pattern-count">{{ pattern.count }}</span>
                <span>{{ pattern.label }}</span>
              </div>
            </div>
            <div v-else class="text-sm text-muted">Повторюваних помилок не знайдено.</div>
          </section>
        </div>

        <section class="mt-lg">
          <h4 class="summary-section-title">Учні для repair-практики</h4>
          <div v-if="lessonSummary.strugglingStudents.length > 0" class="summary-student-list">
            <div v-for="student in lessonSummary.strugglingStudents" :key="student.id" class="summary-student">
              <div class="avatar avatar-sm">{{ student.avatarInitials || student.name.slice(0, 2) }}</div>
              <div>
                <div class="text-sm font-semibold text-bright">{{ student.name }}</div>
                <div class="text-xs text-muted">{{ student.concept }} • {{ student.reason }}</div>
              </div>
            </div>
          </div>
          <div v-else class="text-sm text-muted">Окремий repair зараз не потрібен.</div>
        </section>

        <section class="mt-lg">
          <h4 class="summary-section-title">Що зробити далі</h4>
          <div class="summary-list">
            <div v-for="item in lessonSummary.recommendations" :key="item" class="summary-recommendation">
              {{ item }}
            </div>
          </div>
        </section>
      </div>

      <div v-else-if="isLoadingSummary" class="empty-live-state">
        Збираємо дані уроку...
      </div>

      <template #footer>
        <BaseButton variant="ghost" @click="isSummaryModalOpen = false">Закрити</BaseButton>
        <BaseButton
          v-if="lessonSummary?.active"
          variant="warning"
          :isLoading="isEndingLesson"
          @click="finishLesson"
        >
          Завершити урок
        </BaseButton>
        <BaseButton variant="primary" @click="goToHomeworkDraft">
          📝 Домашнє завдання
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

.lesson-topbar {
  background: rgba(6, 9, 15, 0.92);
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.5rem;
  border-bottom: 1px solid var(--border);
  z-index: 100;
}

.lesson-timer {
  font-size: 1.3rem;
  font-weight: 800;
  color: var(--accent);
  font-family: monospace;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--success);
  animation: pulse-dot 1.5s infinite;
}

@keyframes pulse-dot {
  0% { transform: scale(0.9); opacity: 0.6; }
  50% { transform: scale(1.2); opacity: 1; }
  100% { transform: scale(0.9); opacity: 0.6; }
}

.live-label {
  font-size: 0.7rem;
  color: var(--success);
  text-transform: uppercase;
  font-family: var(--font-sans);
  font-weight: 700;
}

.btn-warning-custom {
  background: var(--warning) !important;
  border-color: var(--warning) !important;
  color: #000 !important;
}

.quick-stats {
  display: flex;
  gap: 1.5rem;
  padding: 0.5rem 1.5rem;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
  z-index: 50;
}

.quick-stat {
  font-size: 0.8rem;
  font-weight: 600;
}

.quick-stat--active { color: var(--success); }
.quick-stat--stuck { color: var(--warning); }
.quick-stat--idle { color: var(--text-muted); }
.quick-stat--help { color: var(--error); }

.lesson-layout-grid {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 1.5rem;
  padding: 1.5rem 0;
}

.students-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.empty-live-state {
  border: 1px dashed var(--border);
  border-radius: var(--radius-lg);
  color: var(--text-secondary);
  padding: 2rem;
  text-align: center;
  background: rgba(148, 163, 184, 0.04);
}

.student-card {
  transition: all var(--transition);
}

.student-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-hover);
}

.student-card--help {
  border-color: rgba(239, 68, 68, 0.4);
  background: rgba(239, 68, 68, 0.02);
}

.student-card--stuck {
  border-color: rgba(245, 158, 11, 0.3);
}

.student-card--done {
  opacity: 0.7;
}

.student-card--idle {
  opacity: 0.6;
}

.student-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.student-identity {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.student-name {
  font-weight: 700;
}

.state-badge {
  font-size: 0.65rem;
  padding: 0.15rem 0.4rem;
  border-radius: var(--radius-sm);
  font-weight: 600;
}

.state-badge--help { background: var(--error-dim); color: var(--error); }
.state-badge--stuck { background: var(--warning-dim); color: var(--warning); }
.state-badge--idle { background: rgba(255, 255, 255, 0.05); color: var(--text-muted); }
.state-badge--active { background: var(--success-dim); color: var(--success); }

.student-error {
  font-size: 0.75rem;
  padding: 0.5rem;
  background: var(--error-dim);
  border-radius: var(--radius-sm);
  color: var(--error);
  display: flex;
  gap: 0.5rem;
  border-left: 2px solid var(--error);
}

.error-patterns {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1.25rem;
}

.error-pattern-count {
  background: var(--error-dim);
  color: var(--error);
  font-size: 0.7rem;
  font-weight: 700;
  padding: 0.1rem 0.4rem;
  border-radius: var(--radius-full);
}

.help-panel {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1.25rem;
  height: fit-content;
}

.help-request {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.form-label {
  font-weight: 600;
}

.banner {
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
}

.banner-error {
  background: var(--error-dim);
  border: 1px solid var(--error);
  color: var(--error);
}

.summary-modal {
  color: var(--text);
}

.summary-hero {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: rgba(6, 9, 15, 0.35);
}

.summary-status {
  align-self: flex-start;
  white-space: nowrap;
  color: var(--success);
  background: var(--success-dim);
  border: 1px solid rgba(34, 197, 94, 0.25);
  border-radius: var(--radius-full);
  padding: 0.25rem 0.75rem;
  font-size: 0.75rem;
  font-weight: 800;
}

.summary-status--closed {
  color: var(--text-secondary);
  background: rgba(148, 163, 184, 0.08);
  border-color: var(--border);
}

.summary-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.75rem;
  margin-top: 1rem;
}

.summary-stat {
  padding: 0.85rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.summary-stat-value {
  display: block;
  color: var(--text-bright);
  font-size: 1.35rem;
  font-weight: 900;
}

.summary-stat-label {
  color: var(--text-muted);
  font-size: 0.75rem;
}

.summary-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-top: 1rem;
}

.summary-section-title {
  color: var(--text-bright);
  font-size: 0.9rem;
  font-weight: 800;
  margin-bottom: 0.65rem;
}

.summary-state-list,
.summary-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.summary-row,
.summary-recommendation,
.summary-student {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.65rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(6, 9, 15, 0.25);
  color: var(--text-secondary);
  font-size: 0.85rem;
}

.summary-student-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.75rem;
}

@media (max-width: 900px) {
  .lesson-layout-grid {
    grid-template-columns: 1fr;
  }

  .summary-grid,
  .summary-student-list {
    grid-template-columns: 1fr;
  }

  .summary-stats {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
