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

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", redirect: "/login" },
    { path: "/login", component: LoginView, meta: { layout: 'auth' } },
    { path: "/student", component: StudentHomeView, meta: { layout: 'app' } },
    { path: "/student/course/python", component: CourseView, meta: { layout: 'app' } },
    { path: "/student/learn/objects-create", component: LearningView, meta: { layout: 'app' } },
    { path: "/teacher", component: TeacherDashboardView, meta: { layout: 'app' } },
    { path: "/teacher/lesson/group-python-a", component: LiveLessonView, meta: { layout: 'app' } },
    { path: "/teacher/watch/petro", component: WatchStudentView, meta: { layout: 'app' } },
    { path: "/teacher/homework", component: HomeworkView, meta: { layout: 'app' } },
    { path: "/teacher/analytics/ai", component: AiAnalyticsView, meta: { layout: 'app' } }
  ],
  scrollBehavior: () => ({ top: 0 })
});

