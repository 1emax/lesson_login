<script setup lang="ts">
import { useLessonStore } from '@/stores/lesson';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { useRouter } from 'vue-router';
import { Eye, MessageCircle, AlertTriangle } from '@lucide/vue';
import { computed, onMounted } from 'vue';

const lessonStore = useLessonStore();
const router = useRouter();

onMounted(() => {
  lessonStore.teacherJoinGroup('python-101');
});

// Derived computed stats for the header
const stats = computed(() => {
  let helpReqs = 0;
  let stuckCount = 0;
  lessonStore.activeStudents.forEach(s => {
    if (s.status === 'help_requested') helpReqs++;
    if (s.status === 'stuck') stuckCount++;
  });
  return { helpReqs, stuckCount, total: lessonStore.activeStudents.length };
});

const watchStudent = (studentId: string, studentName: string) => {
  // In a real app we'd pass ID via route params or Pinia
  router.push({ path: `/teacher/watch/${studentId}`, query: { name: studentName } });
};
</script>

<template>
  <div class="container mt-xl">
    <div class="flex-between mb-lg">
      <div>
        <div class="flex items-center gap-sm mb-xs">
          <router-link to="/teacher" class="text-secondary text-sm hover:text-accent">← Назад до панелі</router-link>
        </div>
        <h1 class="mb-sm">Урок: Група Python-А</h1>
        <p class="text-secondary">
           {{ stats.total }} студентів онлайн • 
           <span v-if="stats.helpReqs > 0" class="text-error font-bold">{{ stats.helpReqs }} потребують допомоги</span>
           <span v-else class="text-success">Всі працюють</span>
        </p>
      </div>
    </div>

    <!-- Student Grid -->
    <div class="grid-3">
      <BaseCard 
        v-for="student in lessonStore.activeStudents" 
        :key="student.id"
        :statusLine="student.status === 'help_requested' ? 'error' : student.status === 'stuck' ? 'warning' : 'success'"
        :glow="student.status === 'help_requested'"
        class="student-card"
      >
        <div class="flex-between mb-md">
          <div class="flex items-center gap-sm">
            <div class="avatar avatar-md" :class="{'pulse-error': student.status === 'help_requested'}">
              {{ student.avatarInitials }}
            </div>
            <div>
              <div class="font-bold">{{ student.name }}</div>
              
              <!-- State Badge -->
              <div class="mt-xs">
                <span v-if="student.status === 'help_requested'" class="state-badge state-badge--help">Потрібна допомога</span>
                <span v-else-if="student.status === 'stuck'" class="state-badge state-badge--slow">Застряг(ла)</span>
                <span v-else-if="student.status === 'active'" class="state-badge state-badge--active">Працює</span>
                <span v-else class="state-badge state-badge--idle">Неактивний</span>
              </div>
            </div>
          </div>
        </div>

        <div class="mb-md">
           <div class="text-sm text-secondary mb-xs">Прогрес:</div>
           <div class="font-mono text-sm">Частина {{ student.partId.split('_').pop() }} • Крок {{ student.stepIndex }}</div>
        </div>

        <!-- Help Message Box -->
        <div v-if="student.status === 'help_requested' && student.helpMessage" class="help-message mb-md">
          <MessageCircle :size="14" class="text-error shrink-0" />
          <span class="text-sm">"{{ student.helpMessage }}"</span>
        </div>
        
        <div v-else-if="student.status === 'stuck'" class="help-message warning mb-md">
           <AlertTriangle :size="14" class="text-warning shrink-0" />
           <span class="text-sm">{{ student.attempts }} невдалих спроб</span>
        </div>

        <BaseButton block @click="watchStudent(student.id, student.name)" :variant="student.status === 'help_requested' ? 'danger' : 'secondary'">
          <Eye :size="16" /> Спостерігати
        </BaseButton>

      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.student-card {
  display: flex;
  flex-direction: column;
}

.shrink-0 {
  flex-shrink: 0;
}

.help-message {
  background: var(--error-dim);
  border-left: 2px solid var(--error);
  padding: 0.5rem 0.75rem;
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
  margin-top: auto;
}

.help-message.warning {
  background: var(--warning-dim);
  border-left-color: var(--warning);
}

.pulse-error {
  box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7);
  animation: pulse-red 2s infinite;
}

@keyframes pulse-red {
  0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
  70% { transform: scale(1); box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
  100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
}
</style>
