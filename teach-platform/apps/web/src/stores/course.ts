import { defineStore } from 'pinia';
import { ref } from 'vue';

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
  // Mock Data
  const courseData = ref<Course>({
    id: 'c_python',
    title: 'Python Основи',
    icon: '🐍',
    themes: [
      {
        id: 't_1',
        title: 'Тема 1: Змінні та Типи',
        parts: [
          { id: 'p_1_1', title: 'Що таке змінна?', stepsCount: 5 },
          { id: 'p_1_2', title: 'Числа і строки', stepsCount: 4 }
        ]
      },
      {
        id: 't_2',
        title: 'Тема 2: Об\'єкти',
        parts: [
          { id: 'p_2_1', title: 'Створення об\'єкта', stepsCount: 7 },
          { id: 'p_2_2', title: 'Зміна властивостей', stepsCount: 5 }
        ]
      }
    ]
  });

  // Mapping of partId to progress state
  const progress = ref<Record<string, ProgressState>>({
    'p_1_1': 'completed',
    'p_1_2': 'completed',
    'p_2_1': 'not_started', // Currently unlocked but not started
    'p_2_2': 'locked'       // Locked because previous part not completed
  });

  const requestUnlock = (partId: string) => {
    if (progress.value[partId] === 'locked') {
      progress.value[partId] = 'pending_unlock';
      // In a real app, this sends a socket event to the teacher
    }
  };

  const teacherApproveUnlock = (partId: string) => {
    if (progress.value[partId] === 'pending_unlock' || progress.value[partId] === 'locked') {
      progress.value[partId] = 'not_started';
    }
  };

  const completePart = (partId: string) => {
    progress.value[partId] = 'completed';
    
    // Auto-unlock logic for the next part
    // Very simplified mock version:
    if (partId === 'p_2_1') {
      teacherApproveUnlock('p_2_2'); // Auto unlock next
    }
  };

  return {
    courseData,
    progress,
    requestUnlock,
    teacherApproveUnlock,
    completePart
  };
});
