<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from '@/api';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import { useI18n } from '@/composables/useI18n';
import { useTeacherStore, type Group, type TeacherStudent } from '@/stores/teacher';
import { useRouter } from 'vue-router';
import { ArrowLeft, BookOpen, Check, Mail, Pencil, PlayCircle } from '@lucide/vue';

const router = useRouter();
const teacherStore = useTeacherStore();
const { t, locale } = useI18n();

const isLoading = ref(false);
const message = ref('');
const processingStudentId = ref<string | null>(null);
const editingGroupId = ref<string | null>(null);
const processingGroupId = ref<string | null>(null);
const groupForm = ref({
  name: '',
  courseId: '',
  studentIds: [] as string[]
});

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
      teacherStore.fetchGroups(),
      teacherStore.fetchCourses()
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

const startEditGroup = (group: Group) => {
  editingGroupId.value = group.id;
  groupForm.value = {
    name: group.name,
    courseId: group.courseId || group.course?.id || '',
    studentIds: group.members.map(member => member.user.id)
  };
};

const cancelEditGroup = () => {
  editingGroupId.value = null;
  groupForm.value = {
    name: '',
    courseId: '',
    studentIds: []
  };
};

const saveGroup = async (groupId: string) => {
  if (!groupForm.value.name.trim()) return;
  processingGroupId.value = groupId;
  try {
    await teacherStore.updateGroup(groupId, {
      name: groupForm.value.name,
      courseId: groupForm.value.courseId || null,
      studentIds: groupForm.value.studentIds
    });
    message.value = t('teacher.users.groupSaved');
    window.setTimeout(() => {
      message.value = '';
    }, 3000);
    cancelEditGroup();
    await Promise.all([
      teacherStore.fetchGroups(),
      teacherStore.fetchDashboardData()
    ]);
  } catch (error) {
    console.error('Failed to update group', error);
  } finally {
    processingGroupId.value = null;
  }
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

            <div v-if="editingGroupId === group.id" class="group-edit-form">
              <label class="group-edit-field">
                <span>{{ t('teacher.users.groupName') }}</span>
                <input
                  v-model="groupForm.name"
                  data-testid="group-name-input"
                  class="group-edit-input"
                  type="text"
                >
              </label>

              <label class="group-edit-field">
                <span>{{ t('teacher.users.groupCourse') }}</span>
                <select
                  v-model="groupForm.courseId"
                  data-testid="group-course-select"
                  class="group-edit-input"
                >
                  <option value="">{{ t('teacher.users.noCourse') }}</option>
                  <option v-for="course in teacherStore.courses" :key="course.id" :value="course.id">
                    {{ course.icon || '📚' }} {{ course.title }}
                  </option>
                </select>
              </label>

              <div class="group-edit-field">
                <span>{{ t('teacher.users.groupStudents') }}</span>
                <div class="group-student-picker">
                  <label
                    v-for="student in activeStudents"
                    :key="student.id"
                    class="group-student-option"
                  >
                    <input
                      v-model="groupForm.studentIds"
                      type="checkbox"
                      :value="student.id"
                    >
                    <span class="avatar avatar-sm">{{ initialsFor(student) }}</span>
                    <span>{{ student.name }}</span>
                  </label>
                </div>
              </div>

              <div class="group-edit-actions">
                <BaseButton variant="ghost" size="sm" @click="cancelEditGroup">
                  {{ t('teacher.users.cancel') }}
                </BaseButton>
                <BaseButton
                  data-testid="save-group-button"
                  variant="primary"
                  size="sm"
                  :isLoading="processingGroupId === group.id"
                  :disabled="!groupForm.name.trim()"
                  @click="saveGroup(group.id)"
                >
                  {{ t('teacher.users.saveGroup') }}
                </BaseButton>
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
                <BaseButton
                  variant="ghost"
                  size="sm"
                  @click="startEditGroup(group)"
                >
                  <Pencil :size="14" /> {{ t('teacher.users.editGroup') }}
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

.group-edit-form {
  display: grid;
  gap: 0.85rem;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border);
}

.group-edit-field {
  display: grid;
  gap: 0.4rem;
  min-width: 0;
  color: var(--text-muted);
  font-size: 0.76rem;
  font-weight: 700;
}

.group-edit-input {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: rgba(6, 9, 15, 0.45);
  color: var(--text);
  padding: 0.62rem 0.7rem;
  font: inherit;
  outline: none;
}

.group-edit-input:focus {
  border-color: var(--accent);
}

.group-student-picker {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.45rem;
  max-height: 190px;
  overflow-y: auto;
}

.group-student-option {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
  padding: 0.45rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: rgba(148, 163, 184, 0.05);
  color: var(--text-secondary);
  font-size: 0.8rem;
  cursor: pointer;
}

.group-student-option span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.group-edit-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 0.5rem;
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

  .group-student-picker {
    grid-template-columns: 1fr;
  }
}
</style>
