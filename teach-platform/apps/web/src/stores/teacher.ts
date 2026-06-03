import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '../api';

export interface Group {
  id: string;
  name: string;
  courseId?: string | null;
  course?: {
    id: string;
    title: string;
    icon?: string | null;
  } | null;
  members: Array<{
    id?: string;
    userId?: string;
    user: {
      id: string;
      name: string;
      email: string;
      avatarInitials?: string | null;
    };
  }>;
}

export interface TeacherStudent {
  id: string;
  name: string;
  email: string;
  avatarInitials?: string | null;
  approved: boolean;
  status?: string | null;
  createdAt?: string;
}

export interface UnlockRequest {
  id: string;
  userId: string;
  partId: string;
  status: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatarInitials?: string | null;
  };
  part: {
    id: string;
    title: string;
  };
}

export const useTeacherStore = defineStore('teacher', () => {
  const groups = ref<Group[]>([]);
  const pendingStudents = ref<TeacherStudent[]>([]);
  const unlockRequests = ref<UnlockRequest[]>([]);
  const dashboardData = ref<any>(null);
  const notifications = ref<any[]>([]);
  const courses = ref<any[]>([]);
  const students = ref<TeacherStudent[]>([]);

  const fetchGroups = async () => {
    try {
      const res = await api.get('/students/groups');
      groups.value = res.data;
    } catch (e) {
      console.error('Failed to fetch groups', e);
    }
  };

  const fetchPendingStudents = async () => {
    try {
      const res = await api.get('/students/pending');
      pendingStudents.value = res.data;
    } catch (e) {
      console.error('Failed to fetch pending students', e);
    }
  };

  const fetchUnlockRequests = async () => {
    try {
      const res = await api.get('/progress/pending');
      unlockRequests.value = res.data;
    } catch (e) {
      console.error('Failed to fetch unlock requests', e);
    }
  };

  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/students/dashboard');
      dashboardData.value = res.data;
    } catch (e) {
      console.error('Failed to fetch dashboard data', e);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/students/notifications');
      notifications.value = res.data;
    } catch (e) {
      console.error('Failed to fetch notifications', e);
    }
  };

  const fetchCourses = async () => {
    try {
      const res = await api.get('/courses');
      courses.value = res.data;
    } catch (e) {
      console.error('Failed to fetch courses', e);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await api.get('/students');
      students.value = res.data;
    } catch (e) {
      console.error('Failed to fetch students', e);
    }
  };

  const createCourse = async (payload: { title: string; icon?: string; description?: string }) => {
    try {
      await api.post('/courses', payload);
    } catch (e) {
      console.error('Failed to create course', e);
      throw e;
    }
  };

  const createGroup = async (payload: { name: string; courseId?: string; studentIds: string[] }) => {
    try {
      await api.post('/students/groups', payload);
    } catch (e) {
      console.error('Failed to create group', e);
      throw e;
    }
  };

  const updateGroup = async (groupId: string, payload: { name: string; courseId?: string | null; studentIds: string[] }) => {
    try {
      await api.patch(`/students/groups/${groupId}`, payload);
    } catch (e) {
      console.error('Failed to update group', e);
      throw e;
    }
  };

  const approveUnlockRequest = async (requestId: string) => {
    try {
      await api.post(`/progress/approve/${requestId}`);
      unlockRequests.value = unlockRequests.value.filter(request => request.id !== requestId);
    } catch (e) {
      console.error('Failed to approve unlock request', e);
      throw e;
    }
  };

  const rejectUnlockRequest = async (requestId: string) => {
    try {
      await api.post(`/progress/reject/${requestId}`);
      unlockRequests.value = unlockRequests.value.filter(request => request.id !== requestId);
    } catch (e) {
      console.error('Failed to reject unlock request', e);
      throw e;
    }
  };

  return {
    groups,
    pendingStudents,
    unlockRequests,
    dashboardData,
    notifications,
    courses,
    students,
    fetchGroups,
    fetchPendingStudents,
    fetchUnlockRequests,
    fetchDashboardData,
    fetchNotifications,
    fetchCourses,
    fetchStudents,
    createCourse,
    createGroup,
    updateGroup,
    approveUnlockRequest,
    rejectUnlockRequest
  };
});
