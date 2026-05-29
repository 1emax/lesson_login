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
    { path: "/login", component: LoginView },
    { path: "/student", component: StudentHomeView },
    { path: "/student/course/python", component: CourseView },
    { path: "/student/learn/objects-create", component: LearningView },
    { path: "/teacher", component: TeacherDashboardView },
    { path: "/teacher/lesson/group-python-a", component: LiveLessonView },
    { path: "/teacher/watch/petro", component: WatchStudentView },
    { path: "/teacher/homework", component: HomeworkView },
    { path: "/teacher/analytics/ai", component: AiAnalyticsView }
  ],
  scrollBehavior: () => ({ top: 0 })
});

