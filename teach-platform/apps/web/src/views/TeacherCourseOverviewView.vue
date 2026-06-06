<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '@/api';

type HeatmapStatus = 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED' | 'LOCKED' | 'PENDING_UNLOCK';

interface CourseOverviewResponse {
  course: {
    id: string;
    title: string;
    icon?: string | null;
    description?: string | null;
  };
  summary: {
    groupsCount: number;
    studentsCount: number;
    averageProgress: number;
    draftStepsCount: number;
    publishedStepsCount: number;
    weakConcepts: string[];
    recentActiveGroup: { id: string; name: string; lastActivityAt: string | null } | null;
  };
  groups: CourseGroup[];
  heatmap: {
    headers: HeatmapHeader[];
    rows: HeatmapRow[];
  };
}

interface CourseGroup {
  id: string;
  name: string;
  membersCount: number;
  lastActivityAt: string | null;
  averageProgress: number;
  helpNeededCount: number;
}

interface HeatmapHeader {
  id: string;
  name: string;
  groupId: string;
  groupName: string;
  lastActivityAt: string | null;
}

interface HeatmapCell {
  userId: string;
  status: HeatmapStatus;
}

interface HeatmapRow {
  id: string;
  label: string;
  cells: HeatmapCell[];
}

const route = useRoute();
const overview = ref<CourseOverviewResponse | null>(null);
const selectedGroupId = ref('all');
const isLoading = ref(false);
const error = ref('');

const courseId = computed(() => String(route.params.courseId || ''));
const editHref = computed(() => `/teacher/courses/${courseId.value}/edit`);
const generateHref = computed(() => `/teacher/courses/${courseId.value}/generate`);

const groupTabs = computed(() => overview.value?.groups || []);

const visibleHeaderIndexes = computed(() => {
  const headers = overview.value?.heatmap.headers || [];
  return headers
    .map((header, index) => ({ header, index }))
    .filter(({ header }) => selectedGroupId.value === 'all' || header.groupId === selectedGroupId.value);
});

const visibleHeaders = computed(() => visibleHeaderIndexes.value.map(item => item.header));

const visibleRows = computed(() => {
  const rows = overview.value?.heatmap.rows || [];
  const indexes = visibleHeaderIndexes.value.map(item => item.index);
  return rows.map(row => ({
    ...row,
    cells: indexes.map(index => row.cells[index] ?? {
      userId: overview.value?.heatmap.headers[index]?.id || `missing-${index}`,
      status: 'LOCKED' as HeatmapStatus
    })
  }));
});

const summaryCards = computed(() => {
  if (!overview.value) return [];

  return [
    { label: 'Групи', value: overview.value.summary.groupsCount, icon: '👥' },
    { label: 'Учні', value: overview.value.summary.studentsCount, icon: '🧑‍💻' },
    { label: 'Прогрес', value: `${overview.value.summary.averageProgress}%`, icon: '📈' },
    { label: 'Чернетки кроків', value: overview.value.summary.draftStepsCount, icon: '📝' }
  ];
});

const statusClass = (status: HeatmapStatus) => {
  if (status === 'COMPLETED') return 'heatmap-cell--green';
  if (status === 'IN_PROGRESS' || status === 'PENDING_UNLOCK') return 'heatmap-cell--yellow';
  if (status === 'NOT_STARTED' || status === 'LOCKED') return 'heatmap-cell--empty';
  return 'heatmap-cell--red';
};

const statusLabel = (status: HeatmapStatus) => {
  const labels: Record<HeatmapStatus, string> = {
    COMPLETED: 'Завершено',
    IN_PROGRESS: 'В процесі',
    NOT_STARTED: 'Не почато',
    LOCKED: 'Закрито',
    PENDING_UNLOCK: 'Очікує доступ'
  };
  return labels[status];
};

const statusMark = (status: HeatmapStatus) => {
  if (status === 'COMPLETED') return '✓';
  if (status === 'IN_PROGRESS' || status === 'PENDING_UNLOCK') return '~';
  return '•';
};

const formatDate = (value: string | null) => {
  if (!value) return 'Немає активності';
  return new Date(value).toLocaleDateString('uk-UA', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const loadOverview = async () => {
  if (!courseId.value) return;
  isLoading.value = true;
  error.value = '';

  try {
    const response = await api.get<CourseOverviewResponse>(`/courses/${courseId.value}/teacher-overview`);
    overview.value = response.data;
    selectedGroupId.value = 'all';
  } catch (loadError) {
    console.error(loadError);
    overview.value = null;
    error.value = 'Не вдалося завантажити огляд курсу.';
  } finally {
    isLoading.value = false;
  }
};

watch(courseId, loadOverview);
onMounted(loadOverview);
</script>

<template>
  <div class="container-wide mt-xl">
    <div v-if="isLoading" class="overview-state">
      Завантаження огляду курсу...
    </div>

    <div v-else-if="error" class="overview-state overview-state--error">
      <span>⚠️</span>
      <span>{{ error }}</span>
    </div>

    <template v-else-if="overview">
      <header class="overview-header mb-lg">
        <div class="overview-heading">
          <RouterLink class="btn btn-ghost btn-sm" to="/teacher/courses">← Курси</RouterLink>
          <div class="overview-title-row">
            <span class="overview-icon">{{ overview.course.icon || '📚' }}</span>
            <div>
              <h1>{{ overview.course.title }}</h1>
              <p class="text-secondary">{{ overview.course.description || 'Огляд навчального стану курсу.' }}</p>
            </div>
          </div>
        </div>

        <div class="overview-actions">
          <RouterLink
            class="btn btn-secondary btn-sm"
            :to="editHref"
            data-testid="course-overview-edit"
          >
            Редагувати
          </RouterLink>
          <RouterLink
            class="btn btn-primary btn-sm"
            :to="generateHref"
            data-testid="course-overview-generate"
          >
            AI генерація
          </RouterLink>
        </div>
      </header>

      <section class="summary-grid mb-xl" aria-label="Підсумок курсу">
        <div v-for="card in summaryCards" :key="card.label" class="summary-card stat-card">
          <div class="stat-icon">{{ card.icon }}</div>
          <div class="stat-value">{{ card.value }}</div>
          <div class="stat-label">{{ card.label }}</div>
        </div>
      </section>

      <section class="overview-layout">
        <div class="skill-map-panel card">
          <div class="section-header">
            <div>
              <div class="skill-map-title">Карта навичок — {{ overview.course.icon || '📚' }} {{ overview.course.title }}</div>
              <p class="text-secondary text-sm">Фільтр за групою зберігає порядок учнів із API.</p>
            </div>
            <button class="btn btn-ghost btn-sm" type="button" :disabled="isLoading" @click="loadOverview">
              Оновити
            </button>
          </div>

          <div class="group-tabs" role="tablist" aria-label="Групи курсу">
            <button
              class="group-tab"
              :class="{ active: selectedGroupId === 'all' }"
              type="button"
              data-testid="course-group-tab-all"
              @click="selectedGroupId = 'all'"
            >
              Усі
            </button>
            <button
              v-for="group in groupTabs"
              :key="group.id"
              class="group-tab"
              :class="{ active: selectedGroupId === group.id }"
              type="button"
              :data-testid="`course-group-tab-${group.id}`"
              @click="selectedGroupId = group.id"
            >
              {{ group.name }}
            </button>
          </div>

          <div v-if="visibleHeaders.length === 0" class="overview-state">
            У вибраній групі поки що немає учнів.
          </div>

          <div v-else class="heatmap-scroll">
            <div class="overview-heatmap" :style="{ '--student-count': String(visibleHeaders.length) }">
              <div class="heatmap-corner">Теми</div>
              <div
                v-for="header in visibleHeaders"
                :key="header.id"
                class="heatmap-header"
                :title="`${header.groupName}: ${formatDate(header.lastActivityAt)}`"
              >
                {{ header.name }}
              </div>

              <template v-for="row in visibleRows" :key="row.id">
                <div class="heatmap-label">{{ row.label }}</div>
                <div
                  v-for="cell in row.cells"
                  :key="`${row.id}-${cell.userId}`"
                  class="heatmap-cell"
                  :class="statusClass(cell.status)"
                  :title="statusLabel(cell.status)"
                >
                  {{ statusMark(cell.status) }}
                </div>
              </template>
            </div>
          </div>
        </div>

        <aside class="group-panel">
          <section class="card">
            <h2 class="panel-title">Групи</h2>
            <div v-if="overview.groups.length === 0" class="text-secondary">
              Групи ще не призначені до курсу.
            </div>
            <div v-else class="group-list">
              <article v-for="group in overview.groups" :key="group.id" class="group-row">
                <div class="group-row__top">
                  <strong>{{ group.name }}</strong>
                  <span class="badge badge-accent text-xs">{{ group.averageProgress }}%</span>
                </div>
                <div class="group-row__meta">
                  <span>{{ group.membersCount }} учнів</span>
                  <span>{{ group.helpNeededCount }} запитів</span>
                </div>
                <div class="text-xs text-muted">{{ formatDate(group.lastActivityAt) }}</div>
              </article>
            </div>
          </section>

          <section class="card">
            <h2 class="panel-title">Фокус</h2>
            <div v-if="overview.summary.weakConcepts.length === 0" class="text-secondary">
              Слабкі теми не виявлені.
            </div>
            <div v-else class="weak-list">
              <span v-for="concept in overview.summary.weakConcepts" :key="concept" class="badge badge-warning">
                {{ concept }}
              </span>
            </div>
          </section>
        </aside>
      </section>
    </template>
  </div>
</template>

<style scoped>
.overview-header {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
}

.overview-heading,
.overview-title-row {
  min-width: 0;
}

.overview-title-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 1rem;
  align-items: center;
  margin-top: 1rem;
}

.overview-title-row h1 {
  margin: 0 0 0.35rem;
  overflow-wrap: anywhere;
}

.overview-icon {
  width: 3.5rem;
  height: 3.5rem;
  display: grid;
  place-items: center;
  border-radius: var(--radius-md);
  background: var(--accent-dim);
  font-size: 1.8rem;
}

.overview-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}

.summary-card {
  min-width: 0;
}

.overview-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 1rem;
  align-items: start;
}

.skill-map-panel {
  min-width: 0;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 1rem;
}

.skill-map-title,
.panel-title {
  margin: 0 0 0.35rem;
  color: var(--text-bright);
  font-size: 1rem;
  overflow-wrap: anywhere;
}

.group-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.group-tab {
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-secondary);
  padding: 0.45rem 0.75rem;
  cursor: pointer;
  transition: all var(--transition);
  max-width: 100%;
  overflow-wrap: anywhere;
}

.group-tab.active,
.group-tab:hover {
  border-color: var(--accent);
  background: var(--accent-dim);
  color: var(--accent-bright);
}

.heatmap-scroll {
  overflow-x: auto;
  padding-bottom: 0.25rem;
}

.overview-heatmap {
  --student-count: 1;
  display: grid;
  grid-template-columns: minmax(120px, 1.1fr) repeat(var(--student-count), minmax(48px, 1fr));
  gap: 0.5rem;
  min-width: max-content;
}

.heatmap-corner,
.heatmap-header,
.heatmap-label {
  color: var(--text-muted);
  font-size: 0.78rem;
}

.heatmap-header {
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.heatmap-label {
  display: flex;
  align-items: center;
  min-height: 2.25rem;
  overflow-wrap: anywhere;
}

.heatmap-cell {
  min-width: 2.25rem;
  height: 2.25rem;
  display: grid;
  place-items: center;
  border-radius: var(--radius-xs);
  font-weight: 700;
}

.heatmap-cell--green {
  background: var(--success-dim);
  color: var(--success);
  border: 1px solid rgba(52, 211, 153, 0.3);
}

.heatmap-cell--yellow {
  background: var(--warning-dim);
  color: var(--warning);
  border: 1px solid rgba(251, 191, 36, 0.3);
}

.heatmap-cell--red {
  background: var(--error-dim);
  color: var(--error);
  border: 1px solid rgba(248, 113, 113, 0.3);
}

.heatmap-cell--empty {
  background: rgba(100, 116, 139, 0.08);
  color: var(--text-muted);
  border: 1px solid var(--border);
}

.group-panel {
  display: grid;
  gap: 1rem;
  min-width: 0;
}

.group-list {
  display: grid;
  gap: 0.75rem;
}

.group-row {
  display: grid;
  gap: 0.35rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border);
}

.group-row:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.group-row__top,
.group-row__meta {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  min-width: 0;
}

.group-row__top strong {
  min-width: 0;
  overflow-wrap: anywhere;
}

.group-row__meta {
  color: var(--text-secondary);
  font-size: 0.82rem;
}

.weak-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.overview-state {
  padding: 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--card);
  color: var(--text-secondary);
}

.overview-state--error {
  display: flex;
  gap: 0.5rem;
  border-color: rgba(248, 113, 113, 0.35);
  background: var(--error-dim);
  color: var(--error);
}

@media (max-width: 960px) {
  .overview-layout,
  .summary-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .overview-header,
  .section-header {
    flex-direction: column;
  }

  .overview-actions {
    width: 100%;
    justify-content: stretch;
  }

  .overview-actions .btn {
    flex: 1 1 auto;
    justify-content: center;
  }
}
</style>
