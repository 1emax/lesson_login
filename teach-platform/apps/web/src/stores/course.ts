import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '../api';
import { useAuthStore } from './auth';

export type ProgressState = 'locked' | 'pending_unlock' | 'not_started' | 'in_progress' | 'completed';

export interface Part {
  id: string;
  title: string;
  stepsCount: number;
}

export interface Theme {
  id: string;
  title: string;
  parts: Part[];
}

export interface Course {
  id: string;
  title: string;
  icon: string;
  themes: Theme[];
}

export const useCourseStore = defineStore('course', () => {
  const courseData = ref<Course | null>(null);
  const progress = ref<Record<string, ProgressState>>({});
  const studentProgress = ref<any>(null);
  const authStore = useAuthStore();

  const fetchCourse = async (courseId: string) => {
    try {
      const res = await api.get(`/courses/${courseId}`);
      courseData.value = res.data;
      
      if (authStore.user) {
        const progRes = await api.get(`/courses/${courseId}/progress/${authStore.user.id}`);
        progress.value = progRes.data;
      }
    } catch (e) {
      console.error('Failed to fetch course', e);
    }
  };

  const fetchStudentProgress = async () => {
    try {
      const res = await api.get('/students/my-progress');
      studentProgress.value = res.data;
    } catch (e) {
      console.error('Failed to fetch student progress', e);
    }
  };

  const requestUnlock = async (partId: string) => {
    if (progress.value[partId] === 'locked' && authStore.user) {
      progress.value[partId] = 'pending_unlock';
      await api.post(`/courses/progress/${partId}`, {
        userId: authStore.user.id,
        status: 'PENDING_UNLOCK'
      });
    }
  };

  // The teacher approves the unlock via the API
  const teacherApproveUnlock = async (requestId: string) => {
    try {
      await api.post(`/progress/approve/${requestId}`);
    } catch (e) {
      console.error('Failed to approve unlock', e);
    }
  };

  const completePart = async (partId: string) => {
    progress.value[partId] = 'completed';
    if (authStore.user) {
      await api.post(`/courses/progress/${partId}`, {
        userId: authStore.user.id,
        status: 'COMPLETED'
      });
    }
  };

  return {
    courseData,
    progress,
    studentProgress,
    fetchCourse,
    fetchStudentProgress,
    requestUnlock,
    teacherApproveUnlock,
    completePart
  };
});
