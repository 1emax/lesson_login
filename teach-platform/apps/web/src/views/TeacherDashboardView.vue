<script setup lang="ts">
import { useAuthStore } from '@/stores/auth';
import { useTeacherStore } from '@/stores/teacher';
import { useRouter } from 'vue-router';
import { ref, computed, onMounted } from 'vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { useI18n } from '@/composables/useI18n';

const authStore = useAuthStore();
const teacherStore = useTeacherStore();
const router = useRouter();
const { t } = useI18n();

onMounted(async () => {
  await Promise.all([
    teacherStore.fetchDashboardData(),
    teacherStore.fetchUnlockRequests()
  ]);
});

const defaultLiveLessonGroupId = 'g_python_a';

const navigateToLiveLesson = (groupId: string = defaultLiveLessonGroupId) => {
  router.push(`/teacher/lesson/${groupId}`);
};

const teacherFirstName = computed(() => authStore.user?.name?.split(' ')[0] || t('nav.teacher'));

const showApprovalBanner = ref(true);
const showCreateCourseModal = ref(false);
const newCourseTitle = ref('');
const newCourseIcon = ref('📚');
const newCourseDescription = ref('');
const isSubmittingCourse = ref(false);

const showCreateGroupModal = ref(false);
const newGroupName = ref('');
const selectedCourseId = ref('');
const selectedStudentIds = ref<string[]>([]);
const isSubmittingGroup = ref(false);
const processingUnlockId = ref('');

const openCreateGroupModal = async () => {
  await Promise.all([
    teacherStore.fetchCourses(),
    teacherStore.fetchStudents()
  ]);
  showCreateGroupModal.value = true;
};

const handleCreateGroup = async () => {
  if (!newGroupName.value.trim()) return;
  isSubmittingGroup.value = true;
  try {
    await teacherStore.createGroup({
      name: newGroupName.value,
      courseId: selectedCourseId.value || undefined,
      studentIds: selectedStudentIds.value
    });
    newGroupName.value = '';
    selectedCourseId.value = '';
    selectedStudentIds.value = [];
    showCreateGroupModal.value = false;
    await teacherStore.fetchDashboardData();
  } catch (error) {
    console.error('Failed to create group', error);
  } finally {
    isSubmittingGroup.value = false;
  }
};

const handleCreateCourse = async () => {
  if (!newCourseTitle.value.trim()) return;
  isSubmittingCourse.value = true;
  try {
    await teacherStore.createCourse({
      title: newCourseTitle.value,
      icon: newCourseIcon.value,
      description: newCourseDescription.value
    });
    newCourseTitle.value = '';
    newCourseIcon.value = '📚';
    newCourseDescription.value = '';
    showCreateCourseModal.value = false;
    await teacherStore.fetchDashboardData();
  } catch (error) {
    console.error('Failed to create course', error);
  } finally {
    isSubmittingCourse.value = false;
  }
};

const hasPendingAlerts = computed(() => {
  const banner = teacherStore.dashboardData?.banner;
  return banner && (teacherStore.unlockRequests.length > 0 || banner.unapprovedStudents > 0);
});

const bannerText = computed(() => {
  const banner = teacherStore.dashboardData?.banner;
  if (!banner) return '';
  const parts = [];
  if (teacherStore.unlockRequests.length > 0) {
    parts.push(`${teacherStore.unlockRequests.length} ${t('teacher.banner.unlock')}`);
  }
  if (banner.unapprovedStudents > 0) {
    parts.push(`${banner.unapprovedStudents} ${t('teacher.banner.approve')}`);
  }
  return parts.join(', ');
});

const scrollToActivity = () => {
  const el = document.querySelector('.activity-panel');
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

const refreshTeacherSignals = async () => {
  await Promise.all([
    teacherStore.fetchDashboardData(),
    teacherStore.fetchUnlockRequests(),
    teacherStore.fetchNotifications()
  ]);
};

const approveUnlock = async (requestId: string) => {
  processingUnlockId.value = requestId;
  try {
    await teacherStore.approveUnlockRequest(requestId);
    await refreshTeacherSignals();
  } catch (error) {
    console.error('Failed to approve unlock request', error);
  } finally {
    processingUnlockId.value = '';
  }
};

const rejectUnlock = async (requestId: string) => {
  processingUnlockId.value = requestId;
  try {
    await teacherStore.rejectUnlockRequest(requestId);
    await refreshTeacherSignals();
  } catch (error) {
    console.error('Failed to reject unlock request', error);
  } finally {
    processingUnlockId.value = '';
  }
};
</script>

<template>
  <div class="container-wide mt-xl">
    <div class="mb-lg">
      <h1 class="mb-sm">{{ t('teacher.dashboard') }}</h1>
      <p class="text-secondary text-lg">Привіт, {{ teacherFirstName }}!</p>
    </div>

    <!-- Pending approval banner -->
    <div v-if="showApprovalBanner && hasPendingAlerts" class="banner banner-warning mb-lg animate-slideDown" id="approvalBanner">
      <span>⚠️</span>
      <span>{{ bannerText }}</span>
      <router-link to="/teacher/users" class="font-semibold" style="color: var(--warning); margin-left: 0.5rem;">{{ t('teacher.banner.view') }} →</router-link>
      <button class="banner-dismiss" @click="showApprovalBanner = false">✕</button>
    </div>

    <section v-if="teacherStore.unlockRequests.length > 0" class="unlock-panel mb-xl animate-slideUp">
      <div class="section-header">
        <h2 class="section-title">🔓 {{ t('teacher.unlock.title') }}</h2>
        <span class="badge badge-warning">{{ teacherStore.unlockRequests.length }}</span>
      </div>

      <div class="unlock-list">
        <article v-for="request in teacherStore.unlockRequests" :key="request.id" class="unlock-card">
          <div class="unlock-student">
            <div class="avatar avatar-sm">
              {{ request.user.avatarInitials || request.user.name.slice(0, 2).toUpperCase() }}
            </div>
            <div>
              <div class="font-semibold text-bright">{{ request.user.name }}</div>
              <div class="text-xs text-muted">{{ new Date(request.createdAt).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }) }}</div>
            </div>
          </div>

          <div class="unlock-target">
            <span class="text-secondary">{{ t('teacher.unlock.requested') }}</span>
            <strong>{{ request.part.title }}</strong>
          </div>

          <div class="unlock-actions">
            <BaseButton
              variant="ghost"
              size="sm"
              :isLoading="processingUnlockId === request.id"
              @click="rejectUnlock(request.id)"
            >
              {{ t('teacher.unlock.reject') }}
            </BaseButton>
            <BaseButton
              variant="primary"
              size="sm"
              :isLoading="processingUnlockId === request.id"
              @click="approveUnlock(request.id)"
            >
              {{ t('teacher.unlock.approve') }}
            </BaseButton>
          </div>
        </article>
      </div>
    </section>

    <!-- Stats -->
    <div v-if="teacherStore.dashboardData" class="grid-4 mb-xl">
      <div class="stat-card card-interactive animate-slideUp stagger-1" @click="router.push('/teacher/users')">
        <div class="stat-icon">👥</div>
        <div class="stat-value">{{ teacherStore.dashboardData.stats.totalStudents }}</div>
        <div class="stat-label">{{ t('teacher.stats.students') }}</div>
      </div>
      <div class="stat-card card-interactive animate-slideUp stagger-2" @click="navigateToLiveLesson()">
        <div class="stat-icon">🟢</div>
        <div class="stat-value">{{ teacherStore.dashboardData.stats.onlineNow }}</div>
        <div class="stat-label">{{ t('teacher.stats.online') }}</div>
      </div>
      <div class="stat-card card-interactive animate-slideUp stagger-3" style="--accent-glow: rgba(248,113,113,0.25);" @click="scrollToActivity">
        <div class="stat-icon">🆘</div>
        <div class="stat-value" style="color: var(--error);">{{ teacherStore.dashboardData.stats.helpRequests }}</div>
        <div class="stat-label">{{ t('teacher.stats.help') }}</div>
      </div>
      <div class="stat-card animate-slideUp stagger-4">
        <div class="stat-icon">📚</div>
        <div class="stat-value">{{ teacherStore.dashboardData.stats.lessonsThisWeek }}</div>
        <div class="stat-label">{{ t('teacher.stats.lessons') }}</div>
      </div>
    </div>

    <!-- Dashboard layout: main + sidebar -->
    <div class="dashboard-layout">

      <!-- LEFT: Main content -->
      <div class="flex-col gap-xl">

        <!-- Groups -->
        <div>
          <div class="section-header">
            <h2 class="section-title">📋 {{ t('teacher.groups') }}</h2>
            <button class="btn btn-ghost btn-sm" @click="openCreateGroupModal">+ {{ t('teacher.groups.new') }}</button>
          </div>

          <div class="flex-col gap-md">
            <div v-if="teacherStore.dashboardData?.groups && teacherStore.dashboardData.groups.length > 0" class="flex-col gap-md">
              <div 
                v-for="(group, index) in teacherStore.dashboardData.groups" 
                :key="group.id" 
                class="group-card animate-slideUp"
                :style="`animation-delay: ${index * 0.1}s`"
              >
                <div class="group-card-header">
                  <h3>{{ group.name }}</h3>
                  <span class="badge badge-success badge-dot">{{ group.membersCount }} {{ t('teacher.stats.students') }}</span>
                </div>
                <div class="group-meta">
                  <span>📖 {{ t('teacher.groups.topic') }}: {{ group.currentTheme }}</span>
                  <span v-if="group.lastLessonDate">📅 {{ t('teacher.groups.lastLesson') }}: {{ new Date(group.lastLessonDate).toLocaleDateString() }}</span>
                  <span v-else>📅 {{ t('teacher.groups.lastLesson') }}: {{ t('teacher.groups.noData') }}</span>
                </div>
                <div v-if="group.helpNeededCount > 0" class="group-alert">
                  ⚡ {{ group.helpNeededCount }} {{ t('teacher.groups.needHelp') }}
                </div>
                <div class="group-actions">
                  <button @click="navigateToLiveLesson(group.id)" class="btn btn-primary btn-sm">▶ {{ t('teacher.startLesson') }}</button>
                  <button class="btn btn-ghost btn-sm" @click="router.push('/teacher/users')">{{ t('teacher.groups.manage') }}</button>
                  <button class="btn btn-ghost btn-sm" @click="router.push('/teacher/analytics/ai')">{{ t('teacher.groups.report') }}</button>
                </div>
              </div>
            </div>
            <div v-else class="text-secondary text-center p-xl">
              Немає активних груп.
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div>
          <h2 class="section-title mb-md">⚡ {{ t('teacher.quick.title') }}</h2>
          <div class="quick-actions">
            <div class="quick-action animate-slideUp stagger-1" @click="showCreateCourseModal = true">
              <span class="qa-icon">➕</span>
              <span>{{ t('teacher.quick.createCourse') }}</span>
            </div>
            <div class="quick-action animate-slideUp stagger-2" @click="router.push('/teacher/courses')">
              <span class="qa-icon">📝</span>
              <span>{{ t('teacher.quick.editContent') }}</span>
            </div>
            <div class="quick-action animate-slideUp stagger-3" @click="router.push('/teacher/ai-generator')">
              <span class="qa-icon">🤖</span>
              <span>{{ t('teacher.quick.aiGen') }}</span>
            </div>
            <div class="quick-action animate-slideUp stagger-4" @click="router.push('/teacher/homework')">
              <span class="qa-icon">📊</span>
              <span>{{ t('teacher.quick.homework') }}</span>
            </div>
          </div>
        </div>

        <!-- Skill Heatmap -->
        <div>
          <h2 class="section-title mb-md" v-if="teacherStore.dashboardData?.groups[0]">🗺️ {{ t('teacher.skillMap') }} — {{ teacherStore.dashboardData.groups[0].name }}</h2>
          <div class="heatmap-container animate-fadeIn" v-if="teacherStore.dashboardData?.heatmap">
            <div class="heatmap-grid" :style="{ gridTemplateColumns: `100px repeat(${teacherStore.dashboardData.heatmap.headers.length}, 1fr)` }">
              <!-- Header row -->
              <div class="heatmap-header"></div>
              <div class="heatmap-header" v-for="h in teacherStore.dashboardData.heatmap.headers" :key="h.id">{{ h.name }}</div>

              <!-- Rows -->
              <template v-for="(row, rIdx) in teacherStore.dashboardData.heatmap.rows" :key="rIdx">
                <div class="heatmap-label">{{ row.label }}</div>
                <div class="heatmap-cell" 
                     v-for="(cell, cIdx) in row.cells" 
                     :key="cIdx"
                     :class="{
                       'heatmap-cell--green': cell.status === 'COMPLETED',
                       'heatmap-cell--yellow': cell.status === 'IN_PROGRESS',
                       'heatmap-cell--red': cell.status === 'NOT_STARTED'
                     }"
                     :data-tooltip="`${teacherStore.dashboardData.heatmap.headers[cIdx].name} — ${cell.status === 'COMPLETED' ? t('teacher.heatmap.good') : (cell.status === 'IN_PROGRESS' ? t('teacher.heatmap.medium') : t('teacher.heatmap.weak'))}`">
                  {{ cell.status === 'COMPLETED' ? '✓' : (cell.status === 'IN_PROGRESS' ? '~' : '✗') }}
                </div>
              </template>
            </div>

            <div class="flex gap-lg mt-md" style="font-size: 0.75rem; color: var(--text-muted);">
              <span class="flex items-center gap-xs"><span class="heatmap-cell heatmap-cell--green" style="width:16px;height:16px;font-size:0.55rem;margin:0;">✓</span> {{ t('teacher.heatmap.good') }}</span>
              <span class="flex items-center gap-xs"><span class="heatmap-cell heatmap-cell--yellow" style="width:16px;height:16px;font-size:0.55rem;margin:0;">~</span> {{ t('teacher.heatmap.medium') }}</span>
              <span class="flex items-center gap-xs"><span class="heatmap-cell heatmap-cell--red" style="width:16px;height:16px;font-size:0.55rem;margin:0;">✗</span> {{ t('teacher.heatmap.weak') }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT: Activity feed -->
      <div class="activity-panel animate-slideUp stagger-3" v-if="teacherStore.dashboardData?.activity">
        <h3>📡 {{ t('teacher.activity') }}</h3>

        <div v-for="(item, index) in teacherStore.dashboardData.activity" :key="item.id" class="feed-item animate-fadeIn" :style="`animation-delay: ${index * 0.1}s`">
          <span class="feed-icon">{{ item.icon }}</span>
          <div>
            <div class="feed-text" v-html="item.text"></div>
            <div class="feed-time">{{ new Date(item.time).toLocaleTimeString('uk-UA', {hour: '2-digit', minute:'2-digit'}) }}</div>
          </div>
        </div>

        <div v-if="teacherStore.dashboardData.activity.length === 0" class="text-xs text-muted mt-md">
          {{ t('teacher.activity.empty') }}
        </div>
      </div>

    </div>
  </div>

  <!-- Create Course Modal -->
  <BaseModal 
    :isOpen="showCreateCourseModal" 
    :title="t('teacher.modal.title')" 
    @close="showCreateCourseModal = false"
  >
    <div style="display: flex; flex-direction: column; gap: 1rem; text-align: left;">
      <div class="form-group" style="display: flex; flex-direction: column; gap: 0.35rem;">
        <label class="form-label">{{ t('teacher.modal.name') }}</label>
        <input 
          type="text" 
          v-model="newCourseTitle" 
          placeholder="Наприклад: ReactJS" 
          required 
          style="width: 100%;"
        />
      </div>

      <div class="form-group" style="display: flex; flex-direction: column; gap: 0.35rem;">
        <label class="form-label">{{ t('teacher.modal.icon') }}</label>
        <input 
          type="text" 
          v-model="newCourseIcon" 
          placeholder="Наприклад: ⚛️" 
          style="width: 100%;"
        />
      </div>

      <div class="form-group" style="display: flex; flex-direction: column; gap: 0.35rem;">
        <label class="form-label">{{ t('teacher.modal.desc') }}</label>
        <textarea 
          v-model="newCourseDescription" 
          placeholder="Короткий опис про що цей курс..." 
          rows="3"
          style="width: 100%; resize: vertical;"
        ></textarea>
      </div>
    </div>

    <template #footer>
      <BaseButton variant="ghost" @click="showCreateCourseModal = false">{{ t('teacher.modal.cancel') }}</BaseButton>
      <BaseButton variant="primary" :isLoading="isSubmittingCourse" @click="handleCreateCourse">{{ t('teacher.modal.create') }}</BaseButton>
    </template>
  </BaseModal>

  <!-- Create Group Modal -->
  <BaseModal 
    :isOpen="showCreateGroupModal" 
    :title="t('teacher.groups.createTitle')" 
    @close="showCreateGroupModal = false"
  >
    <div style="display: flex; flex-direction: column; gap: 1rem; text-align: left;">
      <div class="form-group" style="display: flex; flex-direction: column; gap: 0.35rem;">
        <label class="form-label">{{ t('teacher.groups.labelName') }}</label>
        <input 
          type="text" 
          v-model="newGroupName" 
          :placeholder="t('teacher.groups.placeholderName')" 
          required 
          style="width: 100%;"
        />
      </div>

      <div class="form-group" style="display: flex; flex-direction: column; gap: 0.35rem;">
        <label class="form-label">{{ t('teacher.groups.labelCourse') }}</label>
        <select 
          v-model="selectedCourseId" 
          style="width: 100%; padding: 0.5rem; background: var(--bg-card-solid); border: 1px solid var(--border); border-radius: var(--radius-sm); color: var(--text);"
        >
          <option value="">{{ t('teacher.groups.selectCourse') }}</option>
          <option v-for="course in teacherStore.courses" :key="course.id" :value="course.id">
            {{ course.icon || '📚' }} {{ course.title }}
          </option>
        </select>
      </div>

      <div class="form-group" style="display: flex; flex-direction: column; gap: 0.35rem;">
        <label class="form-label">{{ t('teacher.groups.labelStudents') }}</label>
        <div 
          style="max-height: 150px; overflow-y: auto; border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 0.5rem; display: flex; flex-direction: column; gap: 0.5rem; background: rgba(0,0,0,0.2);"
        >
          <label 
            v-for="student in teacherStore.students" 
            :key="student.id" 
            style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-size: 0.9rem;"
          >
            <input 
              type="checkbox" 
              :value="student.id" 
              v-model="selectedStudentIds" 
            />
            <span>{{ student.name }}</span>
          </label>
          <div v-if="teacherStore.students.length === 0" style="color: var(--text-muted); font-size: 0.85rem; padding: 0.25rem;">
            {{ t('teacher.groups.noStudents') }}
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <BaseButton variant="ghost" @click="showCreateGroupModal = false">{{ t('teacher.modal.cancel') }}</BaseButton>
      <BaseButton variant="primary" :isLoading="isSubmittingGroup" @click="handleCreateGroup">{{ t('teacher.modal.create') }}</BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
/* --- Teacher Dashboard specifics --- */
.dashboard-layout {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 1.5rem;
  align-items: start;
}

.group-card {
  background: var(--bg-card);
  backdrop-filter: blur(12px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1.5rem;
  transition: all var(--transition);
  text-align: left;
}
.group-card:hover {
  border-color: var(--border-hover);
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

.unlock-panel {
  background: var(--bg-card);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(245, 158, 11, 0.28);
  border-radius: var(--radius-lg);
  padding: 1.25rem;
}

.unlock-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.unlock-card {
  display: grid;
  grid-template-columns: minmax(180px, 1fr) minmax(180px, 1.2fr) auto;
  gap: 1rem;
  align-items: center;
  padding: 0.85rem 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: rgba(6, 9, 15, 0.28);
}

.unlock-student,
.unlock-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.unlock-target {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  font-size: 0.85rem;
}

.unlock-target strong {
  color: var(--text-bright);
}

.unlock-actions {
  justify-content: flex-end;
}

.group-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1rem;
}
.group-card-header h3 {
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
}

.group-meta {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin-bottom: 1rem;
  text-align: left;
}
.group-meta span {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.group-alert {
  font-size: 0.8rem;
  color: var(--warning);
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin-bottom: 1rem;
  text-align: left;
}

.group-actions {
  display: flex;
  gap: 0.5rem;
}

/* Quick actions */
.quick-actions {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.75rem;
}
.quick-action {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem 0.75rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition);
  text-align: center;
  color: var(--text-secondary);
  font-size: 0.8rem;
  font-weight: 500;
}
.quick-action:hover {
  border-color: var(--accent);
  color: var(--accent-bright);
  transform: translateY(-2px);
}
.quick-action .qa-icon {
  font-size: 1.5rem;
}

/* Activity feed */
.activity-panel {
  background: var(--bg-card);
  backdrop-filter: blur(12px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1.25rem;
  position: sticky;
  top: calc(var(--topbar-height) + 1.5rem);
  text-align: left;
}
.activity-panel h3 {
  font-size: 1rem;
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0;
}

.feed-item {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1rem;
  text-align: left;
}
.feed-item:last-child {
  margin-bottom: 0;
}
.feed-icon {
  font-size: 1.1rem;
  flex-shrink: 0;
}
.feed-content {
  display: flex;
  flex-direction: column;
  text-align: left;
}
.feed-text {
  font-size: 0.85rem;
  color: var(--text-secondary);
  line-height: 1.4;
}
.feed-text :deep(strong) {
  color: var(--text-bright);
}
.feed-time {
  font-size: 0.7rem;
  color: var(--text-dim);
  margin-top: 0.2rem;
}

/* Heatmap */
.heatmap-container {
  background: var(--bg-card);
  backdrop-filter: blur(12px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1.5rem;
  overflow-x: auto;
}
.heatmap-grid {
  display: grid;
  grid-template-columns: 100px repeat(5, 1fr);
  gap: 4px;
  min-width: 400px;
}
.heatmap-header {
  font-size: 0.7rem;
  color: var(--text-muted);
  text-align: center;
  padding: 0.25rem;
  font-weight: 600;
}

.heatmap-label {
  font-size: 0.8rem;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 0.5rem;
}
.heatmap-cell {
  background: rgba(148, 163, 184, 0.1);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  font-size: 0.8rem;
  color: transparent;
  cursor: default;
  transition: all 0.2s;
}
.heatmap-cell:hover { opacity: 0.8; }
.heatmap-cell--green { background: var(--success-dim); color: var(--success); border: 1px solid rgba(52,211,153,0.3); }
.heatmap-cell--yellow { background: var(--warning-dim); color: var(--warning); border: 1px solid rgba(251,191,36,0.3); }
.heatmap-cell--red { background: var(--error-dim); color: var(--error); border: 1px solid rgba(248,113,113,0.3); }

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}
.section-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--text-bright);
  margin-bottom: 0;
  margin-top: 0;
}

@media (max-width: 1024px) {
  .dashboard-layout { grid-template-columns: 1fr; }
  .activity-panel { position: static; }
  .quick-actions { grid-template-columns: repeat(2, 1fr); }
  .unlock-card {
    grid-template-columns: 1fr;
    align-items: stretch;
  }
  .unlock-actions {
    justify-content: flex-start;
  }
}
@media (max-width: 480px) {
  .quick-actions { grid-template-columns: 1fr 1fr; }
}

/* Base components that might be missing in main.css for the exact look */
.banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
}
.banner-warning { background: var(--warning-dim); border: 1px solid var(--warning); color: var(--warning); }
.banner-dismiss {
  margin-left: auto;
  background: none;
  border: none;
  color: inherit;
  opacity: 0.7;
  cursor: pointer;
  font-size: 1.1rem;
}
.banner-dismiss:hover { opacity: 1; }
</style>
