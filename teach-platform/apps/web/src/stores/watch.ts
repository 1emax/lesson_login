import { defineStore } from 'pinia';
import { ref } from 'vue';

export interface CursorPosition {
  x: number; // 0 to 1 relative to viewport width
  y: number; // 0 to 1 relative to viewport height
  name: string;
}

export const useWatchStore = defineStore('watch', () => {
  // Student side state
  const isTeacherWatching = ref(false);
  const teacherCursor = ref<CursorPosition | null>(null);
  const teacherSelection = ref<string | null>(null);

  // Teacher side state
  const currentlyWatchingStudentId = ref<string | null>(null);

  // Actions
  const startWatching = (studentId: string) => {
    currentlyWatchingStudentId.value = studentId;
    // In real app: emit WebSocket 'join_watch_room'
    // To mock the student seeing it:
    isTeacherWatching.value = true;
  };

  const stopWatching = () => {
    currentlyWatchingStudentId.value = null;
    isTeacherWatching.value = false;
    teacherCursor.value = null;
    teacherSelection.value = null;
  };

  // Called by Teacher view to broadcast mouse
  const updateTeacherCursor = (x: number, y: number, name: string) => {
    if (currentlyWatchingStudentId.value) {
      // Mock broadcasting to student
      teacherCursor.value = { x, y, name };
    }
  };

  // Called by Teacher view when text is selected
  const updateTeacherSelection = (text: string | null) => {
    if (currentlyWatchingStudentId.value) {
      teacherSelection.value = text;
    }
  };

  return {
    isTeacherWatching,
    teacherCursor,
    teacherSelection,
    currentlyWatchingStudentId,
    startWatching,
    stopWatching,
    updateTeacherCursor,
    updateTeacherSelection
  };
});
