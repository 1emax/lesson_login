import { defineStore } from 'pinia';
import { ref } from 'vue';
import { socket } from '../socket';
import { api } from '../api';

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

interface LiveLessonPresence {
  state?: string;
  codeSnapshot?: string | null;
  joinedAt?: string;
  user?: {
    id: string;
    name: string;
    avatarInitials?: string | null;
  };
}

interface StudentStatusPayload {
  studentId: string;
  name: string;
  partId?: string;
  stepIndex?: number;
  status?: StudentStatus;
  helpMessage?: string;
  attempts?: number;
}

export const useLessonStore = defineStore('lesson', () => {
  const activeStudents = ref<ActiveStudent[]>([]);
  const currentSessionId = ref<string | null>(null);
  const currentGroupId = ref<string | null>(null);
  const currentGroupName = ref('');
  const currentCourseLabel = ref('');
  const currentStartedAt = ref<string | null>(null);
  const isLoadingLiveLesson = ref(false);
  let isListeningForStudentStatus = false;

  const defaultGroupId = 'g_python_a';

  const normalizeStatus = (state?: string): StudentStatus => {
    if (state === 'help_requested') return 'help_requested';
    if (state === 'stuck' || state === 'blocked') return 'stuck';
    if (state === 'idle') return 'idle';
    return 'active';
  };

  const initialsFor = (name: string, provided?: string | null) => {
    if (provided) return provided;
    return name
      .split(' ')
      .filter(Boolean)
      .map(part => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'СТ';
  };

  const parseSnapshot = (snapshot?: string | null) => {
    if (!snapshot) return {};
    try {
      return JSON.parse(snapshot);
    } catch {
      return {};
    }
  };

  const upsertStudentStatus = (payload: StudentStatusPayload) => {
    const existingIndex = activeStudents.value.findIndex(s => s.id === payload.studentId);
    const existing = existingIndex > -1 ? activeStudents.value[existingIndex] : undefined;

    const newStatus: ActiveStudent = {
      id: payload.studentId,
      name: payload.name,
      avatarInitials: initialsFor(payload.name, existing?.avatarInitials),
      partId: payload.partId || existing?.partId || 'p_python_objects',
      stepIndex: payload.stepIndex ?? existing?.stepIndex ?? 1,
      status: payload.status || existing?.status || 'active',
      lastActive: Date.now(),
      helpMessage: payload.helpMessage,
      attempts: payload.attempts || existing?.attempts || 1
    };

    if (existingIndex > -1) {
      activeStudents.value[existingIndex] = newStatus;
    } else {
      activeStudents.value.push(newStatus);
    }
  };

  const mapPresenceToStudent = (presence: LiveLessonPresence): ActiveStudent | null => {
    if (!presence.user) return null;
    const snapshot: any = parseSnapshot(presence.codeSnapshot);
    const status = normalizeStatus(presence.state);

    return {
      id: presence.user.id,
      name: presence.user.name,
      avatarInitials: initialsFor(presence.user.name, presence.user.avatarInitials),
      partId: snapshot.partId || 'p_python_objects',
      stepIndex: Number(snapshot.stepIndex || 1),
      status,
      lastActive: presence.joinedAt ? new Date(presence.joinedAt).getTime() : Date.now(),
      helpMessage: snapshot.helpMessage,
      attempts: Number(snapshot.attempts || (status === 'idle' ? 0 : 1))
    };
  };

  const applyLiveLesson = (session: any) => {
    currentSessionId.value = session.id;
    currentGroupId.value = session.groupId || null;
    currentGroupName.value = session.group?.name || '';
    currentStartedAt.value = session.startedAt || null;
    currentCourseLabel.value = session.group?.course
      ? `${session.group.course.icon || '📚'} ${session.group.course.title}`
      : '';

    activeStudents.value = (session.presences || [])
      .map(mapPresenceToStudent)
      .filter(Boolean) as ActiveStudent[];
  };

  const fetchOrStartLiveLesson = async (groupId: string = defaultGroupId) => {
    isLoadingLiveLesson.value = true;
    try {
      try {
        const response = await api.get(`/lessons/live/${groupId}`);
        applyLiveLesson(response.data);
      } catch (error: any) {
        if (error?.response?.status !== 404) throw error;
        const response = await api.post(`/lessons/start/${groupId}`);
        applyLiveLesson(response.data);
      }
    } finally {
      isLoadingLiveLesson.value = false;
    }
  };

  // Call this when Teacher enters Live Lesson View
  const teacherJoinGroup = async (groupId: string = defaultGroupId) => {
    await fetchOrStartLiveLesson(groupId);

    socket.connect();
    socket.emit('joinGroup', { groupId });

    if (!isListeningForStudentStatus) {
      socket.on('group:studentStatus', (payload: StudentStatusPayload) => {
        upsertStudentStatus(payload);
      });
      isListeningForStudentStatus = true;
    }
  };

  // Call this from Student's side when they do something
  const emitStudentStatus = (
    student: any,
    status: StudentStatus,
    helpMessage?: string,
    partId?: string,
    stepIndex?: number,
    attempts?: number,
    groupId: string = defaultGroupId
  ) => {
    if (!student) return;
    socket.connect();
    socket.emit('student:updateStatus', {
      groupId,
      studentId: student.id,
      name: student.name,
      status: status,
      partId: partId || 'p_python_objects',
      stepIndex: stepIndex !== undefined ? stepIndex : 1,
      helpMessage: helpMessage,
      attempts: attempts || 1
    });
  };

  const studentRequestHelp = (
    studentId: string,
    message: string,
    studentName: string = "Студент",
    partId?: string,
    stepIndex?: number,
    attempts?: number,
    groupId: string = defaultGroupId
  ) => {
    emitStudentStatus({ id: studentId, name: studentName }, 'help_requested', message, partId, stepIndex, attempts, groupId);
  };

  const teacherResolveHelp = async (studentId: string, requestId?: string, response?: string) => {
    try {
      if (requestId) {
        await api.post(`/help/${requestId}/answer`, { response: response || 'Вирішено вчителем' });
      }
      
      const student = activeStudents.value.find(s => s.id === studentId);
      if (student) {
        student.status = 'active';
        student.helpMessage = undefined;
      }
      
      socket.emit('teacher:resolveHelp', { studentId });
    } catch (e) {
      console.error('Failed to resolve help request', e);
    }
  };

  return {
    activeStudents,
    currentSessionId,
    currentGroupId,
    currentGroupName,
    currentCourseLabel,
    currentStartedAt,
    isLoadingLiveLesson,
    fetchOrStartLiveLesson,
    teacherJoinGroup,
    emitStudentStatus,
    studentRequestHelp,
    teacherResolveHelp
  };
});
