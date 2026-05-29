import { defineStore } from 'pinia';
import { ref } from 'vue';
import { socket } from '../socket';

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

  // Called by Student on mount
  const joinWatchRoom = (studentId: string) => {
    socket.connect();
    socket.emit('student:joinWatchRoom', { studentId });

    // Listen for cursor updates from teacher
    socket.on('student:cursorMoved', (payload: CursorPosition) => {
      isTeacherWatching.value = true;
      teacherCursor.value = payload;
      
      // Auto-hide cursor after 3 seconds of inactivity
      clearTimeout((window as any).cursorTimeout);
      (window as any).cursorTimeout = setTimeout(() => {
        isTeacherWatching.value = false;
        teacherCursor.value = null;
      }, 3000);
    });
  };

  // Called by Teacher
  const startWatching = (studentId: string) => {
    currentlyWatchingStudentId.value = studentId;
    socket.connect();
    socket.emit('teacher:watchStudent', { studentId });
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
      socket.emit('teacher:cursorMove', {
        studentId: currentlyWatchingStudentId.value,
        x,
        y,
        name
      });
    }
  };

  // Called by Teacher view when text is selected (mocking for now)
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
    joinWatchRoom,
    startWatching,
    stopWatching,
    updateTeacherCursor,
    updateTeacherSelection
  };
});
