<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import { useI18n } from '@/composables/useI18n';
import { useTeacherStore, type Group, type TeacherStudent } from '@/stores/teacher';
import { useRouter } from 'vue-router';
import { ArrowLeft, BookOpen, Check, Mail, PlayCircle } from '@lucide/vue';

const router = useRouter();
const teacherStore = useTeacherStore();
const { t, locale } = useI18n();

const isLoading = ref(false);
const message = ref('');
const processingStudentId = ref<string | null>(null);

const activeStudents = computed(() => {
  return teacherStore.students
    .filter(student => student.approved && student.status !== 'PENDING_APPROVAL')
    .sort((a, b) => a.name.localeCompare(b.name));
});

const pendingStudents = computed(() => {
  return [...teacherStore.pendingStudents].sort((a, b) => a.name.localeCompare(b.name));
});

const activeGroups = computed(() => {
  return teacherStore.groups
    .map(group => ({
      ...group,
      members: group.members.filter(member => member.user)
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
});

const studentGroupsById = computed(() => {
  const membership = new Map<string, Group[]>();

  for (const group of activeGroups.value) {
    for (const member of group.members) {
      const groups = membership.get(member.user.id) ?? [];
      groups.push(group);
      membership.set(member.user.id, groups);
    }
  }

  return membership;
});

const initialsFor = (student: TeacherStudent) => {
  return student.avatarInitials || student.name.slice(0, 2).toUpperCase();
};

const groupsForStudent = (studentId: string) => {
  return studentGroupsById.value.get(studentId) ?? [];
};

const dateLocale = computed(() => locale.value === 'ru' ? 'ru-RU' : 'uk-UA');

const formatDate = (value?: string) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(dateLocale.value);
};

const fetchData = async () => {
  isLoading.value = true;
  try {
    await Promise.all([
      teacherStore.fetchPendingStudents(),
      teacherStore.fetchStudents(),
      teacherStore.fetchGroups()
    ]);
  } finally {
    isLoading.value = false;
  }
};

const approve = async (id: string) => {
  processingStudentId.value = id;
  try {
    await api.post(`/students/approve-user/${id}`);
    message.value = t('teacher.users.approvedMessage');
    window.setTimeout(() => {
      message.value = '';
    }, 3000);
    await Promise.all([
      teacherStore.fetchPendingStudents(),
      teacherStore.fetchStudents(),
      teacherStore.fetchDashboardData()
    ]);
  } catch (error) {
    console.error('Failed to approve student', error);
  } finally {
    processingStudentId.value = null;
  }
};

const openGroupLesson = (groupId: string) => {
  router.push(`/teacher/lesson/${groupId}`);
};

const openCourseBuilder = () => {
  router.push('/teacher/courses');
};

onMounted(fetchData);
</script>

<template>
  <div class="container mt-xl">
    <div class="flex items-center gap-md mb-lg">
      <BaseButton variant="ghost" size="sm" @click="router.push('/teacher')">
        <ArrowLeft :size="16" /> {{ t('teacher.dashboard') }}
      </BaseButton>
    </div>

    <div class="flex-between mb-xl teacher-users-hero">
      <div>
        <h1 class="mb-xs">👥 {{ t('teacher.users.title') }}</h1>
        <p class="text-secondary">{{ t('teacher.users.subtitle') }}</p>
      </div>
      <div class="teacher-users-stats">
        <div class="teacher-users-stat">
          <span>{{ pendingStudents.length }}</span>
          <small>{{ t('teacher.users.pendingTitle') }}</small>
        </div>
        <div class="teacher-users-stat">
          <span>{{ activeStudents.length }}</span>
          <small>{{ t('teacher.users.activeTitle') }}</small>
        </div>
        <div class="teacher-users-stat">
          <span>{{ activeGroups.length }}</span>
          <small>{{ t('teacher.users.groupCount') }}</small>
        </div>
      </div>
    </div>

    <div v-if="message" class="banner banner-success mb-lg animate-slideDown">
      <span>{{ message }}</span>
    </div>

    <div v-if="isLoading" class="text-secondary text-center p-xl">
      {{ t('teacher.users.loading') }}
    </div>

    <template v-else>
      <section class="mb-xl">
        <div class="section-header">
          <h2 class="section-title">🟡 {{ t('teacher.users.pendingTitle') }}</h2>
          <span class="badge badge-warning">{{ pendingStudents.length }}</span>
        </div>

        <div v-if="pendingStudents.length === 0" class="empty-panel">
          <div class="text-xl mb-sm">✓</div>
          <h3>{{ t('teacher.users.pendingEmptyTitle') }}</h3>
          <p>{{ t('teacher.users.pendingEmptyBody') }}</p>
        </div>

        <div v-else class="grid-2">
          <BaseCard
            v-for="student in pendingStudents"
            :key="student.id"
            statusLine="warning"
            class="student-card"
          >
            <div class="student-card__body">
              <div class="avatar avatar-lg">{{ initialsFor(student) }}</div>
              <div class="student-card__content">
                <h3>{{ student.name }}</h3>
                <p class="student-card__email">
                  <Mail :size="14" />
                  {{ student.email }}
                </p>
                <p class="text-muted text-xs mb-0">
                  {{ t('teacher.users.registered') }}: {{ formatDate(student.createdAt) }}
                </p>
              </div>
              <BaseButton
                variant="primary"
                size="sm"
                :isLoading="processingStudentId === student.id"
                @click="approve(student.id)"
              >
                <Check :size="14" /> {{ t('teacher.users.approve') }}
              </BaseButton>
            </div>
          </BaseCard>
        </div>
      </section>

      <section class="mb-xl">
        <div class="section-header">
          <h2 class="section-title">✅ {{ t('teacher.users.activeTitle') }}</h2>
          <span class="badge badge-success badge-dot">{{ activeStudents.length }} {{ t('teacher.stats.students') }}</span>
        </div>

        <div class="grid-3">
          <BaseCard
            v-for="student in activeStudents"
            :key="student.id"
            class="student-card student-card--compact"
          >
            <div class="student-card__body">
              <div class="avatar avatar-md">{{ initialsFor(student) }}</div>
              <div class="student-card__content">
                <h3>{{ student.name }}</h3>
                <p class="student-card__email">
                  <Mail :size="14" />
                  {{ student.email }}
                </p>
                <div class="student-card__groups">
                  <span
                    v-for="group in groupsForStudent(student.id)"
                    :key="group.id"
                    class="badge badge-accent text-xs"
                  >
                    {{ group.name }}
                  </span>
                  <span v-if="groupsForStudent(student.id).length === 0" class="badge badge-muted text-xs">
                    {{ t('teacher.users.noGroup') }}
                  </span>
                </div>
              </div>
            </div>
          </BaseCard>
        </div>
      </section>

      <section>
        <div class="section-header">
          <h2 class="section-title">📋 {{ t('teacher.users.groupsTitle') }}</h2>
          <span class="badge badge-info">{{ activeGroups.length }} {{ t('teacher.users.groupCount') }}</span>
        </div>

        <div v-if="activeGroups.length === 0" class="empty-panel">
          <div class="text-xl mb-sm">📭</div>
          <p>{{ t('teacher.users.noGroups') }}</p>
        </div>

        <div v-else class="grid-2">
          <BaseCard
            v-for="group in activeGroups"
            :key="group.id"
            class="group-management-card"
            interactive
          >
            <template #header>
              <div class="group-management-card__header">
                <div>
                  <h3>{{ group.name }}</h3>
                  <p class="text-secondary text-xs mb-0">
                    <BookOpen :size="14" />
                    {{ t('teacher.users.course') }}:
                    {{ group.course?.icon || '📖' }} {{ group.course?.title || t('teacher.groups.noData') }}
                  </p>
                </div>
                <span class="badge badge-success badge-dot">
                  {{ group.members.length }} {{ t('teacher.users.members') }}
                </span>
              </div>
            </template>

            <div class="group-members">
              <div
                v-for="member in group.members"
                :key="member.user.id"
                class="group-member-chip"
              >
                <span class="avatar avatar-sm">
                  {{ member.user.avatarInitials || member.user.name.slice(0, 2).toUpperCase() }}
                </span>
                <span>{{ member.user.name }}</span>
              </div>
            </div>

            <template #footer>
              <div class="group-actions">
                <BaseButton variant="primary" size="sm" @click="openGroupLesson(group.id)">
                  <PlayCircle :size="14" /> {{ t('teacher.users.openLesson') }}
                </BaseButton>
                <BaseButton variant="ghost" size="sm" @click="openCourseBuilder">
                  <BookOpen :size="14" /> {{ t('teacher.users.openCourse') }}
                </BaseButton>
              </div>
            </template>
          </BaseCard>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.teacher-users-hero {
  gap: 1rem;
  align-items: flex-start;
}

.teacher-users-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(92px, 1fr));
  gap: 0.75rem;
  min-width: 320px;
}

.teacher-users-stat {
  padding: 0.85rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: rgba(15, 23, 42, 0.35);
}

.teacher-users-stat span {
  display: block;
  color: var(--text-bright);
  font-size: 1.5rem;
  font-weight: 800;
  line-height: 1;
}

.teacher-users-stat small {
  display: block;
  color: var(--text-muted);
  font-size: 0.72rem;
  margin-top: 0.35rem;
}

.student-card {
  padding: 1.25rem;
  transition: all var(--transition);
}

.student-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
}

.student-card__body {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.student-card__content {
  min-width: 0;
  flex: 1;
}

.student-card__content h3 {
  margin: 0 0 0.25rem;
  color: var(--text-bright);
  font-size: 1rem;
}

.student-card__email {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--text-secondary);
  font-size: 0.8rem;
  margin: 0 0 0.35rem;
  overflow-wrap: anywhere;
}

.student-card__groups {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.student-card--compact {
  padding: 1rem;
}

.group-management-card {
  padding: 0;
}

.group-management-card__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  width: 100%;
}

.group-management-card__header h3 {
  margin: 0 0 0.35rem;
  color: var(--text-bright);
}

.group-management-card__header p {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.group-members {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.group-member-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  max-width: 100%;
  padding: 0.35rem 0.6rem 0.35rem 0.35rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  background: rgba(148, 163, 184, 0.06);
  font-size: 0.8rem;
}

.group-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.empty-panel {
  padding: 2rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  text-align: center;
  color: var(--text-secondary);
  background: rgba(15, 23, 42, 0.25);
}

.empty-panel h3 {
  margin: 0 0 0.4rem;
  color: var(--text-bright);
}

.empty-panel p {
  margin: 0;
}

.banner-success {
  background: var(--success-dim);
  border: 1px solid var(--success);
  color: var(--success);
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
}

@media (max-width: 768px) {
  .teacher-users-hero {
    flex-direction: column;
  }

  .teacher-users-stats {
    grid-template-columns: 1fr;
    min-width: 0;
    width: 100%;
  }

  .student-card__body,
  .group-management-card__header {
    align-items: flex-start;
  }

  .student-card__body {
    flex-wrap: wrap;
  }
}
</style>
