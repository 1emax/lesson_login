<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useCourseStore } from '@/stores/course';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import { Lock, PlayCircle, CheckCircle, Clock } from '@lucide/vue';

const courseStore = useCourseStore();
const router = useRouter();
const route = useRoute();

onMounted(async () => {
  const courseId = route.params.courseId as string || 'c_python';
  await courseStore.fetchCourse(courseId);

  const unlockPartId = route.query.unlockPart;
  if (typeof unlockPartId === 'string' && courseStore.progress[unlockPartId] === 'locked') {
    selectedUnlockPartId.value = unlockPartId;
    router.replace(`/student/course/${courseId}`);
  }
});

const selectedUnlockPartId = ref<string | null>(null);

const handlePartClick = (partId: string) => {
  const status = courseStore.progress[partId];
  
  if (status === 'locked') {
    selectedUnlockPartId.value = partId;
  } else if (status === 'completed' || status === 'in_progress' || status === 'not_started') {
    router.push(`/student/learn/${partId}`);
  }
};

const submitUnlockRequest = () => {
  if (selectedUnlockPartId.value) {
    courseStore.requestUnlock(selectedUnlockPartId.value);
    selectedUnlockPartId.value = null;
  }
};
</script>

<template>
  <div class="container mt-xl">
    <div class="mb-lg flex-between">
      <div>
        <div class="flex items-center gap-sm mb-xs">
          <router-link to="/student" class="text-secondary text-sm hover:text-accent">← Мої курси</router-link>
        </div>
        <h1 v-if="courseStore.courseData" class="flex items-center gap-sm">
          <span>{{ courseStore.courseData.icon }}</span>
          {{ courseStore.courseData.title }}
        </h1>
        <h1 v-else>Loading...</h1>
      </div>
    </div>

    <!-- Themes List -->
    <div v-if="courseStore.courseData" class="flex-col gap-xl">
      <div v-for="theme in courseStore.courseData.themes" :key="theme.id" class="theme-section">
        <h2 class="mb-md text-lg">{{ theme.title }}</h2>
        
        <div class="grid-2">
          <BaseCard 
            v-for="(part, index) in theme.parts" 
            :key="part.id"
            :interactive="courseStore.progress[part.id] !== 'pending_unlock' && courseStore.progress[part.id] !== 'locked'"
            :class="{ 'opacity-60': courseStore.progress[part.id] === 'locked' }"
            @click="handlePartClick(part.id)"
          >
            <div class="flex-between mb-sm">
              <span class="text-sm font-bold text-muted">Частина {{ index + 1 }}</span>
              
              <!-- Status Badges -->
              <BaseBadge v-if="courseStore.progress[part.id] === 'completed'" variant="success" dot>
                Пройдено
              </BaseBadge>
              <BaseBadge v-else-if="courseStore.progress[part.id] === 'in_progress'" variant="accent" dot>
                В процесі
              </BaseBadge>
              <BaseBadge v-else-if="courseStore.progress[part.id] === 'pending_unlock'" variant="warning">
                <Clock :size="12" class="mr-1" style="display:inline" /> Запит надіслано
              </BaseBadge>
              <BaseBadge v-else-if="courseStore.progress[part.id] === 'locked'" variant="muted">
                <Lock :size="12" class="mr-1" style="display:inline" /> Заблоковано
              </BaseBadge>
              <BaseBadge v-else variant="info" outline>
                Доступно
              </BaseBadge>
            </div>

            <h3 class="mb-md text-lg">{{ part.title }}</h3>
            
            <div class="flex-between items-center mt-auto">
              <span class="text-xs text-secondary">{{ part.stepsCount }} кроків</span>
              
              <!-- Action Buttons -->
              <BaseButton 
                v-if="courseStore.progress[part.id] === 'locked'" 
                variant="secondary" 
                size="sm"
                @click.stop="selectedUnlockPartId = part.id"
              >
                <Lock :size="14" /> Запросити доступ
              </BaseButton>
              
              <BaseButton 
                v-else-if="courseStore.progress[part.id] === 'completed'" 
                variant="ghost" 
                size="sm"
              >
                <CheckCircle :size="14" /> Повторити
              </BaseButton>
              
              <BaseButton 
                v-else-if="courseStore.progress[part.id] !== 'pending_unlock'" 
                variant="primary" 
                size="sm"
              >
                <PlayCircle :size="14" /> Почати
              </BaseButton>
            </div>
          </BaseCard>
        </div>
      </div>
    </div>

    <!-- Unlock Request Modal -->
    <BaseModal 
      :isOpen="!!selectedUnlockPartId" 
      title="Запит на розблокування"
      @close="selectedUnlockPartId = null"
    >
      <p class="mb-md text-secondary">
        Ця частина заблокована. Зазвичай потрібно спочатку пройти попередні частини.
      </p>
      <p class="mb-lg text-secondary">
        Якщо ви впевнені, що готові, ви можете надіслати запит вчителю на дострокове розблокування.
      </p>
      
      <template #footer>
        <BaseButton variant="ghost" @click="selectedUnlockPartId = null">Скасувати</BaseButton>
        <BaseButton variant="primary" @click="submitUnlockRequest">Надіслати запит</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.opacity-60 {
  opacity: 0.6;
}
.theme-section {
  position: relative;
}
.mr-1 {
  margin-right: 0.25rem;
}
</style>
