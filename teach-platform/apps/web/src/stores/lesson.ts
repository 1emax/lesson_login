import { defineStore } from 'pinia';
import { ref } from 'vue';

export type StudentStatus = 'active' | 'idle' | 'stuck' | 'help_requested';

export interface ActiveStudent {
  id: string;
  name: string;
  avatarInitials: string;
  partId: string;
  stepIndex: number;
  status: StudentStatus;
  lastActive: number; // timestamp
  helpMessage?: string;
  attempts: number;
}

export const useLessonStore = defineStore('lesson', () => {
  // Mock data representing the real-time board
  const activeStudents = ref<ActiveStudent[]>([
    {
      id: 'u_123',
      name: 'Маша К.',
      avatarInitials: 'МК',
      partId: 'p_2_1',
      stepIndex: 2,
      status: 'active',
      lastActive: Date.now() - 1000 * 30, // 30s ago
      attempts: 1
    },
    {
      id: 'u_124',
      name: 'Петро С.',
      avatarInitials: 'ПС',
      partId: 'p_2_1',
      stepIndex: 3,
      status: 'stuck',
      lastActive: Date.now() - 1000 * 60 * 5, // 5m ago
      attempts: 5
    },
    {
      id: 'u_125',
      name: 'Оля В.',
      avatarInitials: 'ОВ',
      partId: 'p_1_2',
      stepIndex: 4,
      status: 'help_requested',
      lastActive: Date.now() - 1000 * 60 * 2, // 2m ago
      helpMessage: 'Не розумію куди писати console.log',
      attempts: 3
    }
  ]);

  const studentRequestHelp = (studentId: string, message: string) => {
    const student = activeStudents.value.find(s => s.id === studentId);
    if (student) {
      student.status = 'help_requested';
      student.helpMessage = message;
      student.lastActive = Date.now();
    }
  };

  const teacherResolveHelp = (studentId: string) => {
    const student = activeStudents.value.find(s => s.id === studentId);
    if (student) {
      student.status = 'active';
      student.helpMessage = undefined;
    }
  };

  return {
    activeStudents,
    studentRequestHelp,
    teacherResolveHelp
  };
});
