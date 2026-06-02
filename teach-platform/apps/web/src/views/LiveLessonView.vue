<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useLessonStore, type StudentStatus } from '@/stores/lesson';
import { api } from '@/api';
import { socket } from '@/socket';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import { Eye } from '@lucide/vue';

const lessonStore = useLessonStore();
const router = useRouter();

const openRequests = ref<any[]>([]);
const teacherReplies = ref<Record<string, string>>({});
const isRepairModalOpen = ref(false);
const selectedRepairSkill = ref('');

// Seed data to make sure the view looks high-fidelity as designed when no live socket is active
const seededStudents = ref<any[]>([
  { id: '1', name: 'Петро', avatarInitials: 'ПК', partId: 'p_python_objects', stepIndex: 2, status: 'help_requested', helpMessage: 'Не розумію чому помилка з комою', attempts: 5, lastActive: Date.now() },
  { id: '2', name: 'Оля', avatarInitials: 'ОС', partId: 'p_python_objects', stepIndex: 1, status: 'stuck', attempts: 4, lastActive: Date.now() },
  { id: '3', name: 'Діма', avatarInitials: 'ДМ', partId: 'p_python_variables', stepIndex: 5, status: 'stuck', attempts: 2, lastActive: Date.now() },
  { id: '4', name: 'Маша', avatarInitials: 'МК', partId: 'p_python_objects', stepIndex: 4, status: 'active', attempts: 1, lastActive: Date.now() },
  { id: '5', name: 'Сашко', avatarInitials: 'СЛ', partId: 'p_python_objects', stepIndex: 3, status: 'active', attempts: 2, lastActive: Date.now() },
  { id: '6', name: 'Настя', avatarInitials: 'НВ', partId: 'p_python_objects', stepIndex: 2, status: 'active', attempts: 1, lastActive: Date.now() },
  { id: '7', name: 'Олег', avatarInitials: 'ОП', partId: 'p_python_variables', stepIndex: 3, status: 'idle', attempts: 0, lastActive: Date.now() - 360000 },
  { id: '8', name: 'Аня', avatarInitials: 'АБ', partId: 'p_python_objects', stepIndex: 4, status: 'active', attempts: 0, lastActive: Date.now() }
]);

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

// Merged student list between real WebSocket students and high-fidelity mockups
const students = computed(() => {
  const list = [...lessonStore.activeStudents];
  
  // Fill missing students from the seed array to match design
  seededStudents.value.forEach(seed => {
    if (!list.some(s => s.name === seed.name)) {
      list.push(seed);
    }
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

// Ticking Timer
const timerSeconds = ref(47 * 60 + 32);
const timerDisplay = computed(() => {
  const h = String(Math.floor(timerSeconds.value / 3600)).padStart(2, '0');
  const m = String(Math.floor((timerSeconds.value % 3600) / 60)).padStart(2, '0');
  const s = String(timerSeconds.value % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
});

let timerInterval: any = null;
const startTimer = () => {
  timerInterval = setInterval(() => {
    timerSeconds.value++;
  }, 1000);
};

// Stop & Repair Command
const launchRepair = () => {
  if (!selectedRepairSkill.value) return;
  socket.emit('teacher:launchRepair', {
    groupId: 'python-101',
    skill: selectedRepairSkill.value
  });
  isRepairModalOpen.value = false;
  alert(`🚀 Ремонтний раунд для навички "${selectedRepairSkill.value}" успішно запущено для всієї групи!`);
};

const watchStudent = (studentId: string, studentName: string) => {
  router.push({ path: `/teacher/watch/${studentId}`, query: { name: studentName } });
};

onMounted(async () => {
  lessonStore.teacherJoinGroup('python-101');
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
        <BaseButton variant="ghost" size="sm" @click="router.push('/teacher')">
          ← Завершити
        </BaseButton>
        <span class="text-secondary font-medium">🐍 Python — Група А</span>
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
        <BaseButton variant="ghost" size="sm">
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
                  <span class="mr-1">📄 learning-screen</span>
                  <span>Частина {{ student.partId.split('_').pop() }} • Крок {{ student.stepIndex }}</span>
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

            <!-- Error Patterns Summary -->
            <div class="error-patterns mt-xl">
              <h4 class="text-sm font-semibold text-muted mb-sm">📊 Часті помилки зараз</h4>
              <div class="error-pattern-item flex items-center gap-md py-xs border-b border-border">
                <span class="error-pattern-count">3</span>
                <span class="text-secondary text-sm">пропущена кома в об'єкті</span>
              </div>
              <div class="error-pattern-item flex items-center gap-md py-xs border-b border-border">
                <span class="error-pattern-count">2</span>
                <span class="text-secondary text-sm">undefined variable</span>
              </div>
              <div class="error-pattern-item flex items-center gap-md py-xs">
                <span class="error-pattern-count">1</span>
                <span class="text-secondary text-sm">функція не викликана</span>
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
                    placeholder="Написати відповідь..." 
                    rows="3" 
                    class="input-base text-sm w-full"
                    style="background: var(--bg-input); border: 1px solid var(--border); color: var(--text); padding: 0.5rem; border-radius: var(--radius-sm); outline: none; width: 100%; resize: none;"
                  ></textarea>
                </div>

                <BaseButton block variant="primary" size="sm" @click="submitAnswer(req.id, req.userId)">
                  Відправити відповідь
                </BaseButton>
              </div>
            </div>

            <!-- Resolved history section -->
            <div class="mt-xl">
              <div class="text-xs text-muted mb-sm font-medium">Вирішені раніше:</div>
              <div class="py-xs border-b border-border font-mono text-xs text-muted">
                ✅ <strong class="text-secondary">Маша</strong> — «що таке const» — 30 хв тому
              </div>
              <div class="py-xs font-mono text-xs text-muted">
                ✅ <strong class="text-secondary">Діма</strong> — «console.log не працює» — 40 хв тому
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

@media (max-width: 900px) {
  .lesson-layout-grid {
    grid-template-columns: 1fr;
  }
}
</style>
