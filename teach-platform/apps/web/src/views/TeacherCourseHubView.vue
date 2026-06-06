<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api';

interface CourseSummary {
  id: string;
  title: string;
  icon?: string | null;
  description?: string | null;
}

const courses = ref<CourseSummary[]>([]);
const isLoading = ref(false);
const error = ref('');

const sortedCourses = computed(() => courses.value);

const loadCourses = async () => {
  isLoading.value = true;
  error.value = '';

  try {
    const response = await api.get<CourseSummary[]>('/courses');
    courses.value = response.data;
  } catch (loadError) {
    console.error(loadError);
    error.value = 'Не вдалося завантажити курси.';
  } finally {
    isLoading.value = false;
  }
};

onMounted(loadCourses);
</script>

<template>
  <div class="container-wide mt-xl">
    <div class="course-hub-header mb-lg">
      <div>
        <h1 class="mb-xs">Курси</h1>
        <p class="text-secondary">Оберіть курс, щоб переглянути групи, прогрес і карту навичок.</p>
      </div>
      <button class="btn btn-secondary btn-sm" type="button" :disabled="isLoading" @click="loadCourses">
        Оновити
      </button>
    </div>

    <div v-if="error" class="course-state course-state--error mb-lg">
      <span>⚠️</span>
      <span>{{ error }}</span>
    </div>

    <div v-if="isLoading" class="course-state">
      Завантаження курсів...
    </div>

    <div v-else-if="!error && sortedCourses.length === 0" class="course-state">
      Курсів поки що немає.
    </div>

    <section v-else class="course-grid" aria-label="Список курсів">
      <article
        v-for="course in sortedCourses"
        :key="course.id"
        class="course-card card"
        :data-testid="`course-card-${course.id}`"
      >
        <div class="course-card__main">
          <div class="course-card__icon">{{ course.icon || '📚' }}</div>
          <div class="course-card__copy">
            <h2>{{ course.title }}</h2>
            <p>{{ course.description || 'Опис курсу ще не додано.' }}</p>
          </div>
        </div>

        <div class="course-card__actions">
          <RouterLink
            class="btn btn-primary btn-sm"
            :to="`/teacher/courses/${course.id}`"
            :data-testid="`open-course-${course.id}`"
          >
            Відкрити
          </RouterLink>
          <RouterLink class="btn btn-secondary btn-sm" :to="`/teacher/courses/${course.id}/edit`">
            Редагувати
          </RouterLink>
          <RouterLink class="btn btn-ghost btn-sm" :to="`/teacher/courses/${course.id}/generate`">
            AI
          </RouterLink>
        </div>
      </article>
    </section>
  </div>
</template>

<style scoped>
.course-hub-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}

.course-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1.25rem;
  min-width: 0;
}

.course-card__main {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
  min-width: 0;
}

.course-card__icon {
  width: 3rem;
  height: 3rem;
  display: grid;
  place-items: center;
  border-radius: var(--radius-md);
  background: var(--accent-dim);
  font-size: 1.6rem;
}

.course-card__copy {
  min-width: 0;
}

.course-card__copy h2 {
  margin: 0 0 0.35rem;
  color: var(--text-bright);
  font-size: 1.15rem;
  overflow-wrap: anywhere;
}

.course-card__copy p {
  margin: 0;
  color: var(--text-muted);
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.course-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.course-state {
  padding: 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--card);
  color: var(--text-secondary);
}

.course-state--error {
  display: flex;
  gap: 0.5rem;
  border-color: rgba(248, 113, 113, 0.35);
  background: var(--error-dim);
  color: var(--error);
}

@media (max-width: 640px) {
  .course-hub-header {
    flex-direction: column;
  }

  .course-card__actions .btn {
    flex: 1 1 auto;
    justify-content: center;
  }
}
</style>
