<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { api } from '@/api';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import { useRouter } from 'vue-router';
import { ArrowLeft, Check } from '@lucide/vue';

const router = useRouter();
const pendingStudents = ref<any[]>([]);
const isLoading = ref(false);
const message = ref('');

const fetchPending = async () => {
  isLoading.value = true;
  try {
    const res = await api.get('/students/pending');
    pendingStudents.value = res.data;
  } catch (error) {
    console.error('Failed to fetch pending students', error);
  } finally {
    isLoading.value = false;
  }
};

const approve = async (id: string) => {
  try {
    await api.post(`/students/approve-user/${id}`);
    message.value = 'Студент активований успішно! 🎉';
    setTimeout(() => message.value = '', 3000);
    await fetchPending();
  } catch (error) {
    console.error('Failed to approve student', error);
  }
};

onMounted(() => {
  fetchPending();
});
</script>

<template>
  <div class="container mt-xl">
    <div class="flex items-center gap-md mb-lg">
      <BaseButton variant="ghost" size="sm" @click="router.push('/teacher')">
        <ArrowLeft :size="16" /> Панель вчителя
      </BaseButton>
    </div>

    <div class="flex-between mb-xl">
      <div>
        <h1 class="mb-xs">👥 Активація акаунтів</h1>
        <p class="text-secondary">Підтвердження реєстрацій нових студентів</p>
      </div>
    </div>

    <!-- Success Message Alert -->
    <div v-if="message" class="banner banner-success mb-lg animate-slideDown">
      <span>{{ message }}</span>
    </div>

    <div v-if="isLoading" class="text-secondary text-center p-xl">
      Завантаження реєстрацій...
    </div>

    <div v-else-if="pendingStudents.length === 0" class="card p-xl text-center text-secondary">
      <div class="text-xl mb-md">🎉 Чудова робота!</div>
      <p>Немає нових реєстрацій студентів, що потребують активації.</p>
    </div>

    <div v-else class="grid-2">
      <BaseCard 
        v-for="student in pendingStudents" 
        :key="student.id"
        statusLine="warning"
        class="student-approval-card"
      >
        <div class="flex-between items-center">
          <div class="flex items-center gap-sm">
            <div class="avatar avatar-lg flex-shrink-0" style="background: linear-gradient(135deg, var(--accent), #c084fc);">
              {{ student.name.substring(0, 2).toUpperCase() }}
            </div>
            <div>
              <h3 class="m-0 text-bright">{{ student.name }}</h3>
              <p class="text-secondary text-xs mb-0">{{ student.email }}</p>
              <p class="text-muted text-xs mb-0">Реєстрація: {{ new Date(student.createdAt).toLocaleDateString('uk-UA') }}</p>
            </div>
          </div>
          <BaseButton variant="primary" size="sm" @click="approve(student.id)">
            <Check :size="14" /> Активувати
          </BaseButton>
        </div>
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.student-approval-card {
  padding: 1.5rem;
  transition: all var(--transition);
}
.student-approval-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
}
.flex-shrink-0 {
  flex-shrink: 0;
}
.banner-success {
  background: var(--success-dim);
  border: 1px solid var(--success);
  color: var(--success);
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
}
</style>
