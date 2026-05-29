import { defineStore } from 'pinia';
import { ref } from 'vue';
import { socket } from '../socket';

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
  const activeStudents = ref<ActiveStudent[]>([]);

  // Call this when Teacher enters Live Lesson View
  const teacherJoinGroup = (groupId: string = 'python-101') => {
    socket.connect();
    socket.emit('joinGroup', { groupId });

    // Listen for status updates from students
    socket.on('group:studentStatus', (payload: any) => {
      const existingIndex = activeStudents.value.findIndex(s => s.id === payload.studentId);
      
      const newStatus = {
        id: payload.studentId,
        name: payload.name,
        avatarInitials: payload.name.substring(0,2).toUpperCase(),
        partId: payload.partId,
        stepIndex: payload.stepIndex,
        status: payload.status,
        lastActive: Date.now(),
        helpMessage: payload.helpMessage,
        attempts: payload.attempts || 1
      };

      if (existingIndex > -1) {
        activeStudents.value[existingIndex] = newStatus;
      } else {
        activeStudents.value.push(newStatus);
      }
    });
  };

  // Call this from Student's side when they do something
  const emitStudentStatus = (student: any, status: StudentStatus, helpMessage?: string) => {
    socket.connect();
    socket.emit('student:updateStatus', {
      groupId: 'python-101',
      studentId: student.id,
      name: student.name,
      status: status,
      partId: 'p_2_1', // Currently hardcoded in UI prototype
      stepIndex: 2, // Hardcoded
      helpMessage: helpMessage,
      attempts: 1
    });
  };

  const studentRequestHelp = (studentId: string, message: string, studentName: string = "Студент") => {
    emitStudentStatus({ id: studentId, name: studentName }, 'help_requested', message);
  };

  const teacherResolveHelp = (studentId: string) => {
    const student = activeStudents.value.find(s => s.id === studentId);
    if (student) {
      student.status = 'active';
      student.helpMessage = undefined;
      // Should emit something back to student, but keeping local state for teacher for now
    }
  };

  return {
    activeStudents,
    teacherJoinGroup,
    emitStudentStatus,
    studentRequestHelp,
    teacherResolveHelp
  };
});
