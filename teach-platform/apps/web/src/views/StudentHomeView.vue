<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useCourseStore } from '@/stores/course';
import { api } from '@/api';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import ProgressBar from '@/components/ui/ProgressBar.vue';
import { Flame, Star, Clock, TrendingUp, BookOpen } from '@lucide/vue';
import { useRouter } from 'vue-router';

const authStore = useAuthStore();
const courseStore = useCourseStore();
const router = useRouter();
const homeworkItems = ref<any[]>([]);
const selectedHomework = ref<any | null>(null);
const homeworkAnswers = ref<Record<string, string>>({});
const isSubmittingHomework = ref(false);
const homeworkMessage = ref('');

onMounted(async () => {
  await courseStore.fetchStudentProgress();
  await fetchHomework();
});

const handleCourseAction = (courseId: string) => {
  router.push(`/student/course/${courseId}`);
};

const fetchHomework = async () => {
  if (!authStore.user) return;
  try {
    const response = await api.get('/homework/student/me');
    homeworkItems.value = response.data;
  } catch (error) {
    console.error('Failed to fetch homework', error);
  }
};

const parseTasks = (homework: any) => {
  try {
    return JSON.parse(homework.tasksJson || '[]');
  } catch {
    return [];
  }
};

const activeHomework = computed(() => {
  return homeworkItems.value.filter(item => !item.submissions?.length).slice(0, 3);
});

const completedHomework = computed(() => {
  return homeworkItems.value.filter(item => item.submissions?.length).slice(0, 2);
});

const openHomework = (homework: any) => {
  selectedHomework.value = homework;
  homeworkMessage.value = '';
  homeworkAnswers.value = {};
  for (const task of parseTasks(homework)) {
    homeworkAnswers.value[task.id] = '';
  }
};

const submitHomework = async () => {
  if (!selectedHomework.value || !authStore.user) return;
  isSubmittingHomework.value = true;
  homeworkMessage.value = '';

  try {
    const tasks = parseTasks(selectedHomework.value);
    const answeredCount = tasks.filter((task: any) => homeworkAnswers.value[task.id]?.trim()).length;
    const score = tasks.length > 0 ? Math.round((answeredCount / tasks.length) * 100) : 0;

    await api.post(`/homework/${selectedHomework.value.id}/submit`, {
      answersJson: JSON.stringify(homeworkAnswers.value),
      score
    });

    homeworkMessage.value = 'Домашнє завдання відправлено.';
    await fetchHomework();
    selectedHomework.value = null;
  } catch (error) {
    console.error('Failed to submit homework', error);
    homeworkMessage.value = 'Не вдалося відправити домашнє завдання.';
  } finally {
    isSubmittingHomework.value = false;
  }
};
</script>

<template>
  <div class="container mt-xl">
    <!-- Welcome Section -->
    <div class="mb-lg">
      <h1 class="mb-sm">Привіт, {{ authStore.user?.name.split(' ')[0] || 'Студент' }}! 👋</h1>
      <p class="text-secondary text-lg">Продовжуй навчання — ти на правильному шляху.</p>
    </div>

    <!-- Stats Row -->
    <div v-if="courseStore.studentProgress" class="grid-4 mb-xl">
      <BaseCard class="stat-card">
        <Flame class="stat-icon text-warning mb-sm" :size="28" />
        <div class="stat-value">{{ courseStore.studentProgress.stats.streak }}</div>
        <div class="stat-label">дні поспіль</div>
      </BaseCard>
      
      <BaseCard class="stat-card">
        <Star class="stat-icon text-accent mb-sm" :size="28" />
        <div class="stat-value">{{ courseStore.studentProgress.stats.completedParts }}</div>
        <div class="stat-label">частин пройдено</div>
      </BaseCard>

      <BaseCard class="stat-card">
        <Clock class="stat-icon text-info mb-sm" :size="28" />
        <div class="stat-value">{{ courseStore.studentProgress.stats.timeSpent }}</div>
        <div class="stat-label">год цього тижня</div>
      </BaseCard>

      <BaseCard class="stat-card">
        <TrendingUp class="stat-icon text-success mb-sm" :size="28" />
        <div class="stat-value">{{ courseStore.studentProgress.stats.overallProgress }}%</div>
        <div class="stat-label">загальний прогрес</div>
      </BaseCard>
    </div>

    <!-- Main Content: Course Cards -->
    <h2 class="mb-md">Мої курси</h2>
    <div v-if="courseStore.studentProgress?.courses && courseStore.studentProgress.courses.length > 0" class="grid-2">
      <BaseCard 
        v-for="course in courseStore.studentProgress.courses" 
        :key="course.id"
        interactive 
        :statusLine="course.progress > 0 ? 'accent' : undefined" 
        @click="handleCourseAction(course.id)"
      >
        <div class="flex-between mb-md">
          <div class="flex items-center gap-sm">
            <span class="text-xl">{{ course.icon }}</span>
            <h3 class="m-0">{{ course.title }}</h3>
          </div>
          <span class="text-xs text-muted">{{ course.lastActive }}</span>
        </div>
        
        <p class="text-secondary mb-md">Поточна: {{ course.currentTheme }}</p>
        
        <div class="mb-lg">
          <div class="flex-between mb-xs">
            <span class="text-xs text-muted">Прогрес курсу</span>
            <span class="text-xs text-accent font-bold">{{ course.progress }}%</span>
          </div>
          <ProgressBar :progress="course.progress" size="sm" />
        </div>

        <BaseButton 
          block 
          :variant="course.progress > 0 ? 'primary' : 'secondary'"
          @click.stop="handleCourseAction(course.id)"
        >
          {{ course.progress > 0 ? 'Продовжити →' : 'Почати курс' }}
        </BaseButton>
      </BaseCard>
    </div>
    <div v-else class="text-secondary text-center p-xl">
      Не знайдено доступних курсів.
    </div>

    <!-- Homework -->
    <div class="mt-xl">
      <h2 class="mb-md">📝 Домашнє завдання</h2>
      <div v-if="homeworkMessage" class="homework-message mb-md">{{ homeworkMessage }}</div>

      <div v-if="activeHomework.length > 0" class="grid-2">
        <BaseCard
          v-for="homework in activeHomework"
          :key="homework.id"
          data-testid="student-homework-card"
          interactive
          statusLine="warning"
          @click="openHomework(homework)"
        >
          <div class="flex-between mb-md">
            <div class="flex items-center gap-sm">
              <BookOpen class="text-warning" :size="22" />
              <h3 class="m-0">{{ homework.title }}</h3>
            </div>
            <span class="badge badge-warning text-xs">Потрібно здати</span>
          </div>

          <p class="text-secondary text-sm mb-md">
            {{ parseTasks(homework).length }} завдань
            <span v-if="homework.deadline"> • до {{ new Date(homework.deadline).toLocaleDateString('uk-UA') }}</span>
          </p>

          <BaseButton block variant="primary" @click.stop="openHomework(homework)">
            Виконати
          </BaseButton>
        </BaseCard>
      </div>

      <div v-else class="text-secondary text-sm p-lg card">
        Нових домашніх завдань немає.
      </div>

      <div v-if="completedHomework.length > 0" class="completed-homework mt-md">
        <div class="text-xs text-muted mb-sm">Вже відправлено:</div>
        <div v-for="homework in completedHomework" :key="homework.id" class="completed-row">
          <span>{{ homework.title }}</span>
          <span>{{ homework.submissions[0]?.score ?? 0 }}%</span>
        </div>
      </div>
    </div>

    <!-- Quick Diagnostics Action -->
    <div class="mt-xl mb-xl">
      <h2 class="mb-md">⚡ Швидкі дії</h2>
      <BaseCard class="diagnostic-card animate-pulse-border">
        <div class="flex-between items-center flex-wrap gap-md">
          <div>
            <h3 class="m-0 text-bright">🧪 Доступна діагностика: Python — Змінні та функції</h3>
            <p class="text-secondary text-sm mb-0 mt-xs">Перевірте свої залишкові знання за 5 хвилин та отримайте додаткові очки навичок!</p>
          </div>
          <BaseButton variant="primary" size="sm" @click="handleCourseAction('c_python')">
            Пройти (5 хв)
          </BaseButton>
        </div>
      </BaseCard>
    </div>

    <!-- Recent Achievements -->
    <div class="mt-xl pb-xl">
      <h2 class="mb-md">🏆 Досягнення</h2>
      <div class="flex gap-md flex-wrap">
        <div class="badge-card card flex-center gap-xs">
          <span class="text-xl">🚀</span>
          <div>
            <div class="font-bold text-sm">Швидкий старт</div>
            <div class="text-xs text-muted">Завершено 1-й крок</div>
          </div>
        </div>
        <div class="badge-card card flex-center gap-xs">
          <span class="text-xl">💎</span>
          <div>
            <div class="font-bold text-sm">Перший об'єкт</div>
            <div class="text-xs text-muted">Створено JS об'єкт</div>
          </div>
        </div>
        <div class="badge-card card flex-center gap-xs">
          <span class="text-xl">🔥</span>
          <div>
            <div class="font-bold text-sm">Ніколи не здаюсь</div>
            <div class="text-xs text-muted">5 спроб до перемоги</div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <BaseModal
    :isOpen="!!selectedHomework"
    :title="selectedHomework?.title"
    maxWidth="760px"
    @close="selectedHomework = null"
  >
    <div v-if="selectedHomework" class="homework-modal">
      <div
        v-for="(task, index) in parseTasks(selectedHomework)"
        :key="task.id"
        class="homework-task"
      >
        <div class="task-title">
          <span class="task-number">{{ index + 1 }}</span>
          <div>
            <h4>{{ task.title }}</h4>
            <div class="text-xs text-muted">{{ task.type }} • {{ task.layer || 'task' }}</div>
          </div>
        </div>
        <p class="text-secondary text-sm">{{ task.prompt }}</p>
        <pre v-if="task.code" class="task-code">{{ task.code }}</pre>
        <textarea
          v-model="homeworkAnswers[task.id]"
          data-testid="homework-answer-box"
          class="answer-box"
          rows="3"
          placeholder="Напиши відповідь або код..."
        ></textarea>
      </div>
    </div>

    <template #footer>
      <BaseButton variant="ghost" @click="selectedHomework = null">Скасувати</BaseButton>
      <BaseButton
        data-testid="submit-homework-button"
        variant="primary"
        :isLoading="isSubmittingHomework"
        @click="submitHomework"
      >
        Відправити
      </BaseButton>
    </template>
  </BaseModal>
</template>


<style scoped>
.stat-card {
  padding: 1.25rem;
  text-align: center;
  position: relative;
  overflow: hidden;
}

.stat-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--accent), #c084fc);
  opacity: 0.6;
}

.stat-value {
  font-size: 1.75rem;
  font-weight: 800;
  color: var(--text-bright);
  line-height: 1;
  margin-bottom: 0.25rem;
}

.stat-label {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.diagnostic-card {
  padding: 1.5rem;
  position: relative;
  overflow: hidden;
}

.animate-pulse-border {
  animation: pulse-border 2s infinite alternate;
}

@keyframes pulse-border {
  0% {
    box-shadow: 0 0 5px rgba(99, 102, 241, 0.2);
    border-color: var(--border);
  }
  100% {
    box-shadow: 0 0 15px rgba(99, 102, 241, 0.5);
    border-color: var(--accent);
  }
}

.badge-card {
  padding: 0.75rem 1.25rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  transition: all var(--transition);
}

.badge-card:hover {
  border-color: var(--border-hover);
  transform: translateY(-2px);
}

.homework-message {
  padding: 0.75rem 1rem;
  background: var(--accent-dim);
  color: var(--accent-bright);
  border: 1px solid rgba(129, 140, 248, 0.25);
  border-radius: var(--radius-md);
  font-size: 0.9rem;
}

.completed-homework {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 0.75rem;
  background: var(--bg-card);
}

.completed-row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.45rem 0;
  color: var(--text-secondary);
  font-size: 0.85rem;
  border-bottom: 1px solid var(--border);
}

.completed-row:last-child {
  border-bottom: none;
}

.homework-task {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1rem;
  margin-bottom: 1rem;
  background: rgba(6, 9, 15, 0.28);
}

.task-title {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
  margin-bottom: 0.75rem;
}

.task-title h4 {
  margin: 0 0 0.15rem;
}

.task-number {
  display: inline-flex;
  width: 1.6rem;
  height: 1.6rem;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: var(--accent-dim);
  color: var(--accent-bright);
  font-weight: 800;
  flex-shrink: 0;
}

.task-code {
  white-space: pre-wrap;
  padding: 0.75rem;
  border-radius: var(--radius-sm);
  background: rgba(0, 0, 0, 0.28);
  color: var(--text-bright);
  font-family: var(--font-mono);
  font-size: 0.8rem;
  line-height: 1.5;
  overflow-x: auto;
}

.answer-box {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: rgba(6, 9, 15, 0.42);
  color: var(--text);
  padding: 0.65rem;
  resize: vertical;
  outline: none;
}

.answer-box:focus {
  border-color: var(--accent);
}

</style>
