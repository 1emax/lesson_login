import { createRouter, createWebHistory } from "vue-router";
import AiAnalyticsView from "@/views/AiAnalyticsView.vue";
import CourseView from "@/views/CourseView.vue";
import HomeworkView from "@/views/HomeworkView.vue";
import LearningView from "@/views/LearningView.vue";
import LiveLessonView from "@/views/LiveLessonView.vue";
import LoginView from "@/views/LoginView.vue";
import PendingApprovalView from "@/views/PendingApprovalView.vue";
import StudentHomeView from "@/views/StudentHomeView.vue";
import TeacherDashboardView from "@/views/TeacherDashboardView.vue";
import TeacherAiGeneratorView from "@/views/TeacherAiGeneratorView.vue";
import TeacherCourseHubView from "@/views/TeacherCourseHubView.vue";
import TeacherCourseOverviewView from "@/views/TeacherCourseOverviewView.vue";
import TeacherCoursesView from "@/views/TeacherCoursesView.vue";
import WatchStudentView from "@/views/WatchStudentView.vue";
import TeacherUsersView from "@/views/TeacherUsersView.vue";
import { useAuthStore } from "@/stores/auth";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", redirect: "/login" },
    { path: "/login", component: LoginView, meta: { layout: 'auth' } },
    { path: "/pending", component: PendingApprovalView, meta: { layout: 'auth' } },
    { path: "/student", component: StudentHomeView, meta: { layout: 'app', requiresAuth: true, roles: ['STUDENT'], requiresApproved: true } },
    { path: "/student/course/:courseId", component: CourseView, meta: { layout: 'app', requiresAuth: true, roles: ['STUDENT'], requiresApproved: true } },
    { path: "/student/learn/:partId", component: LearningView, meta: { layout: 'app', requiresAuth: true, roles: ['STUDENT'], requiresApproved: true } },
    { path: "/teacher", component: TeacherDashboardView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/users", component: TeacherUsersView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/courses", component: TeacherCourseHubView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/courses/:courseId", component: TeacherCourseOverviewView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/courses/:courseId/edit", component: TeacherCoursesView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/ai-generator", component: TeacherAiGeneratorView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/courses/:courseId/generate", component: TeacherAiGeneratorView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/courses/:courseId/themes/:themeId/generate", component: TeacherAiGeneratorView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/courses/:courseId/themes/:themeId/parts/:partId/generate", component: TeacherAiGeneratorView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/lesson/group-python-a", redirect: "/teacher/lesson/g_python_a" },
    { path: "/teacher/lesson/:groupId", component: LiveLessonView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/watch/:id", component: WatchStudentView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/homework", component: HomeworkView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } },
    { path: "/teacher/analytics/ai", component: AiAnalyticsView, meta: { layout: 'app', requiresAuth: true, roles: ['TEACHER'] } }
  ],
  scrollBehavior: () => ({ top: 0 })
});

const normalizeRole = (role?: string | null) => role?.toString().toUpperCase();

const homeForRole = (role?: string) => {
  if (role === 'TEACHER') return '/teacher';
  return '/student';
};

router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore();
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth);
  const allowedRoles = to.matched.flatMap(record => record.meta.roles || []) as string[];
  const requiresApproved = to.matched.some(record => record.meta.requiresApproved);

  // If not loaded from local storage yet
  if (!authStore.isAuthenticated && localStorage.getItem('skillforge-token')) {
    await authStore.restoreSession();
  }

  const role = normalizeRole(authStore.user?.role);

  if (to.path === '/login' && authStore.isAuthenticated) {
    if (role === 'STUDENT' && authStore.user?.approved === false) {
      next('/pending');
      return;
    }
    next(homeForRole(role));
    return;
  }

  if (requiresAuth && !authStore.isAuthenticated) {
    next('/login');
    return;
  }

  if (allowedRoles.length > 0 && (!role || !allowedRoles.includes(role))) {
    next(homeForRole(role));
    return;
  }

  if (requiresApproved && authStore.user?.approved === false) {
    next('/pending');
    return;
  }

  next();
});
