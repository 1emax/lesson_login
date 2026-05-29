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
  const authStore = useAuthStore();

  const fetchCourse = async (courseId: string) => {
    try {
      const res = await api.get(`/courses/${courseId}`);
      courseData.value = res.data;
    } catch (e) {
      console.error('Failed to fetch course', e);
    }
  };

  const requestUnlock = async (partId: string) => {
    if (progress.value[partId] === 'locked' && authStore.user) {
      progress.value[partId] = 'pending_unlock';
      // In a full implementation, we'd POST to a real unlock endpoint
      // For now, we mock the local state update so the UI reacts immediately.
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

  const completePart = (partId: string) => {
    progress.value[partId] = 'completed';
  };

  return {
    courseData,
    progress,
    fetchCourse,
    requestUnlock,
    teacherApproveUnlock,
    completePart
  };
});
