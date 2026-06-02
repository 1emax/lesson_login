import { createRouter, createWebHistory } from "vue-router";
import AiAnalyticsView from "@/views/AiAnalyticsView.vue";
import CourseView from "@/views/CourseView.vue";
import HomeworkView from "@/views/HomeworkView.vue";
import LearningView from "@/views/LearningView.vue";
import LiveLessonView from "@/views/LiveLessonView.vue";
import LoginView from "@/views/LoginView.vue";
import StudentHomeView from "@/views/StudentHomeView.vue";
import TeacherDashboardView from "@/views/TeacherDashboardView.vue";
import WatchStudentView from "@/views/WatchStudentView.vue";
import TeacherUsersView from "@/views/TeacherUsersView.vue";
import { useAuthStore } from "@/stores/auth";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", redirect: "/login" },
    { path: "/login", component: LoginView, meta: { layout: 'auth' } },
    { path: "/student", component: StudentHomeView, meta: { layout: 'app', requiresAuth: true } },
    { path: "/student/course/:courseId", component: CourseView, meta: { layout: 'app', requiresAuth: true } },
    { path: "/student/learn/:partId", component: LearningView, meta: { layout: 'app', requiresAuth: true } },
    { path: "/teacher", component: TeacherDashboardView, meta: { layout: 'app', requiresAuth: true } },
    { path: "/teacher/users", component: TeacherUsersView, meta: { layout: 'app', requiresAuth: true } },
    { path: "/teacher/lesson/group-python-a", component: LiveLessonView, meta: { layout: 'app', requiresAuth: true } },
    { path: "/teacher/watch/:id", component: WatchStudentView, meta: { layout: 'app', requiresAuth: true } },
    { path: "/teacher/homework", component: HomeworkView, meta: { layout: 'app', requiresAuth: true } },
    { path: "/teacher/analytics/ai", component: AiAnalyticsView, meta: { layout: 'app', requiresAuth: true } }
  ],
  scrollBehavior: () => ({ top: 0 })
});


router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore();
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth);

  // If not loaded from local storage yet
  if (!authStore.isAuthenticated && localStorage.getItem('skillforge-token')) {
    await authStore.restoreSession();
  }

  if (requiresAuth && !authStore.isAuthenticated) {
    next('/login');
  } else {
    next();
  }
});

