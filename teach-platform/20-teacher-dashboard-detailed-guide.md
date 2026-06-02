# 20. Teacher Dashboard Implementation Guide

## 1. Overview and Requirements
This document details the implementation of a fully functional Teacher Dashboard for the TeachPlatform. The dashboard will be accessible at `http://127.0.0.1:5173/teacher` and provide real-time insights, group management, skill heatmaps, and activity tracking.

### Core Features:
1. **Real-time Stats**: Total students, online status, help requests, active lessons.
2. **Group Management**: List of assigned groups, quick actions (start lesson, manage, report).
3. **Skill Heatmap**: A visual matrix showing student proficiency across different topics.
4. **Activity Feed**: Real-time websocket-powered feed of student activities (completions, stuck alerts).
5. **Notifications**: Dropdown for unlock requests, AI draft readiness, and help requests.
6. **Quick Actions**: Shortcuts for creating courses, editing content, AI generation.

### Credentials
- **Email**: `lemaxe@gmail.com`
- **Password**: `admin123` (Need to update `.env` `TEACHER_PASSWORD_HASH` to match `admin123` bcrypt hash).

---

## 2. Database Schema (Prisma)
To support the dashboard, the following Prisma schema models are required (or need updating):

```prisma
model User {
  id        String   @id @default(uuid())
  email     String   @unique
  password  String
  role      Role     @default(STUDENT) // TEACHER, STUDENT, ADMIN
  firstName String
  lastName  String
  // Relations
  studentGroups GroupStudent[]
  teacherGroups Group[]        @relation("TeacherGroups")
  activities    ActivityLog[]
}

model Group {
  id          String   @id @default(uuid())
  name        String
  teacherId   String
  teacher     User     @relation("TeacherGroups", fields: [teacherId], references: [id])
  students    GroupStudent[]
  courseId    String
  course      Course   @relation(fields: [courseId], references: [id])
}

model GroupStudent {
  groupId   String
  studentId String
  group     Group @relation(fields: [groupId], references: [id])
  student   User  @relation(fields: [studentId], references: [id])
  @@id([groupId, studentId])
}

model ConceptMastery {
  id        String   @id @default(uuid())
  studentId String
  concept   String   // e.g., 'Variables', 'Functions'
  level     MasteryLevel // POOR, MEDIUM, GOOD
  updatedAt DateTime @updatedAt
}

model ActivityLog {
  id        String   @id @default(uuid())
  type      ActivityType // COMPLETED, STUCK, HELP_REQUEST, AI_READY
  message   String
  userId    String?
  user      User?    @relation(fields: [userId], references: [id])
  groupId   String?
  createdAt DateTime @default(now())
}
```

---

## 3. Backend Implementation (NestJS)

### 3.1. Auth Module Update
Ensure `apps/api/src/auth/auth.service.ts` validates the teacher role during login and issues a JWT containing `{ sub: userId, role: 'TEACHER' }`.

### 3.2. Dashboard Controller
Create `apps/api/src/dashboard/dashboard.controller.ts` to serve dashboard data:

```typescript
@Controller('api/teacher/dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('TEACHER')
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get('stats')
  async getStats(@Request() req) {
    return this.dashboardService.getTeacherStats(req.user.id);
  }

  @Get('groups')
  async getGroups(@Request() req) {
    return this.dashboardService.getTeacherGroups(req.user.id);
  }

  @Get('heatmap/:groupId')
  async getGroupHeatmap(@Param('groupId') groupId: string) {
    return this.dashboardService.getSkillHeatmap(groupId);
  }

  @Get('activities')
  async getRecentActivities(@Request() req) {
    return this.dashboardService.getRecentActivities(req.user.id);
  }
}
```

### 3.3. Real-Time WebSockets (ActivityGateway)
Create `apps/api/src/dashboard/activity.gateway.ts`:

```typescript
@WebSocketGateway({ cors: { origin: 'http://127.0.0.1:5173' } })
export class ActivityGateway implements OnGatewayConnection {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    // Authenticate and join teacher to a personal room
    const token = client.handshake.auth.token;
    // ... verify token ...
    client.join(`teacher_${teacherId}`);
  }

  // Called by other services when an event occurs
  notifyTeacher(teacherId: string, activity: any) {
    this.server.to(`teacher_${teacherId}`).emit('newActivity', activity);
  }
}
```

---

## 4. Frontend Implementation (Vue 3)

### 4.1. Router Configuration
In `apps/web/src/router/index.ts`:

```typescript
import { createRouter, createWebHistory } from 'vue-router';
import TeacherLayout from '@/views/teacher/TeacherLayout.vue';
import TeacherDashboard from '@/views/teacher/TeacherDashboard.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/teacher',
      component: TeacherLayout,
      meta: { requiresAuth: true, role: 'TEACHER' },
      children: [
        { path: '', name: 'TeacherDashboard', component: TeacherDashboard }
      ]
    }
  ]
});
export default router;
```

### 4.2. Pinia Stores
Create `apps/web/src/stores/useDashboardStore.ts`:

```typescript
import { defineStore } from 'pinia';
import api from '@/api/client';

export const useDashboardStore = defineStore('dashboard', {
  state: () => ({
    stats: { students: 0, online: 0, helpRequests: 0, lessonsThisWeek: 0 },
    groups: [],
    heatmapData: { concepts: [], students: [], scores: [] },
    activities: [],
    notifications: []
  }),
  actions: {
    async fetchDashboardData() {
      const [stats, groups, activities] = await Promise.all([
        api.get('/api/teacher/dashboard/stats'),
        api.get('/api/teacher/dashboard/groups'),
        api.get('/api/teacher/dashboard/activities')
      ]);
      this.stats = stats.data;
      this.groups = groups.data;
      this.activities = activities.data;
    },
    async fetchHeatmap(groupId: string) {
      const res = await api.get(`/api/teacher/dashboard/heatmap/${groupId}`);
      this.heatmapData = res.data;
    },
    addActivity(activity: any) {
      this.activities.unshift(activity);
    }
  }
});
```

### 4.3. Topbar & Layout Component (`TeacherLayout.vue`)
Contains the persistent navigation, language/theme togglers, and the notification dropdown.

```vue
<template>
  <div class="min-h-screen bg-slate-900 text-slate-100">
    <nav class="topbar flex justify-between items-center p-4 border-b border-slate-800">
      <div class="logo font-bold text-xl">🎯 SkillForge</div>
      <div class="flex gap-4">
        <router-link to="/teacher" class="nav-link active">Головна</router-link>
        <router-link to="/teacher/courses" class="nav-link">Курси</router-link>
        <router-link to="/teacher/students" class="nav-link">Учні</router-link>
      </div>
      <div class="flex items-center gap-4">
        <button @click="toggleTheme" class="p-2">🌙</button>
        <div class="flex gap-2">
          <button class="active">UA</button>
          <button>RU</button>
        </div>
        <NotificationDropdown :notifications="dashboardStore.notifications" />
        <ProfileDropdown />
      </div>
    </nav>
    <main class="p-6">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import { useDashboardStore } from '@/stores/useDashboardStore';
import NotificationDropdown from '@/components/teacher/NotificationDropdown.vue';
import ProfileDropdown from '@/components/teacher/ProfileDropdown.vue';

const dashboardStore = useDashboardStore();
const toggleTheme = () => { /* Logic to switch data-theme on html element */ };
</script>
```

### 4.4. Main Dashboard Component (`TeacherDashboard.vue`)
This corresponds to the main HTML content, broken into Vue sub-components.

```vue
<template>
  <div class="container mx-auto">
    <!-- Banner -->
    <div v-if="hasPendingApprovals" class="bg-yellow-900/50 text-yellow-200 p-4 rounded-lg mb-6 flex justify-between">
      <span>⚠️ 1 запит на розблокування, 2 нових учні очікують підтвердження</span>
      <button @click="dismissBanner">✕</button>
    </div>

    <!-- Stats -->
    <DashboardStats :stats="store.stats" class="mb-8" />

    <div class="grid grid-cols-1 lg:grid-cols-4 gap-6">
      <!-- Main Content (Left) -->
      <div class="lg:col-span-3 flex flex-col gap-8">
        
        <!-- Groups List -->
        <section>
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-xl font-bold">📋 Мої групи</h2>
            <button class="btn btn-sm btn-ghost">+ Нова група</button>
          </div>
          <div class="flex flex-col gap-4">
            <GroupCard v-for="group in store.groups" :key="group.id" :group="group" />
          </div>
        </section>

        <!-- Quick Actions -->
        <section>
          <h2 class="text-xl font-bold mb-4">⚡ Швидкі дії</h2>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <QuickActionCard icon="➕" label="Створити курс" />
            <QuickActionCard icon="📝" label="Редагувати контент" />
            <QuickActionCard icon="🤖" label="AI Генерація" />
            <QuickActionCard icon="📊" label="Звіти" />
          </div>
        </section>

        <!-- Heatmap -->
        <section>
          <h2 class="text-xl font-bold mb-4">🗺️ Карта навичок</h2>
          <SkillHeatmap :data="store.heatmapData" />
        </section>
      </div>

      <!-- Activity Feed (Right) -->
      <div class="lg:col-span-1">
        <ActivityFeed :activities="store.activities" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useDashboardStore } from '@/stores/useDashboardStore';
import { useActivitySocket } from '@/composables/useActivitySocket';
import DashboardStats from '@/components/teacher/DashboardStats.vue';
import GroupCard from '@/components/teacher/GroupCard.vue';
import QuickActionCard from '@/components/teacher/QuickActionCard.vue';
import SkillHeatmap from '@/components/teacher/SkillHeatmap.vue';
import ActivityFeed from '@/components/teacher/ActivityFeed.vue';

const store = useDashboardStore();
const hasPendingApprovals = ref(true);

const dismissBanner = () => { hasPendingApprovals.value = false; };

onMounted(async () => {
  await store.fetchDashboardData();
  if(store.groups.length > 0) {
    await store.fetchHeatmap(store.groups[0].id);
  }
});

// Initialize WebSocket connection for real-time updates
useActivitySocket((activity) => {
  store.addActivity(activity);
});
</script>
```

### 4.5. The Skill Heatmap Component (`SkillHeatmap.vue`)
This requires a dynamic grid layout rendering concept mastery.

```vue
<template>
  <div class="bg-slate-800/80 p-6 rounded-xl border border-slate-700 overflow-x-auto">
    <div class="grid gap-1 min-w-max" :style="gridStyle">
      <!-- Header Row -->
      <div class="text-xs text-slate-400 p-1 font-semibold text-center"></div>
      <div v-for="student in data.students" :key="student.id" class="text-xs text-slate-400 p-1 font-semibold text-center">
        {{ student.name }}
      </div>

      <!-- Concept Rows -->
      <template v-for="concept in data.concepts" :key="concept.id">
        <div class="text-sm flex items-center p-1">{{ concept.name }}</div>
        <div v-for="student in data.students" :key="`${concept.id}-${student.id}`" 
             class="flex items-center justify-center rounded-md h-8 w-8 mx-auto cursor-help transition-transform hover:scale-110"
             :class="getCellClass(getStudentScore(student.id, concept.id))"
             :title="`${student.name} — ${getScoreLabel(getStudentScore(student.id, concept.id))}`">
          {{ getCellIcon(getStudentScore(student.id, concept.id)) }}
        </div>
      </template>
    </div>

    <!-- Legend -->
    <div class="flex gap-4 mt-6 text-xs text-slate-400">
      <span class="flex items-center gap-2"><span class="w-4 h-4 flex items-center justify-center rounded-sm bg-green-500/20 text-green-400">✓</span> Добре</span>
      <span class="flex items-center gap-2"><span class="w-4 h-4 flex items-center justify-center rounded-sm bg-yellow-500/20 text-yellow-400">~</span> Середньо</span>
      <span class="flex items-center gap-2"><span class="w-4 h-4 flex items-center justify-center rounded-sm bg-red-500/20 text-red-400">✗</span> Слабко</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ data: any }>();

const gridStyle = computed(() => {
  const cols = props.data.students?.length || 0;
  return { gridTemplateColumns: `120px repeat(${cols}, 1fr)` };
});

const getStudentScore = (studentId: string, conceptId: string) => {
  return props.data.scores.find(s => s.studentId === studentId && s.conceptId === conceptId)?.level || 'MEDIUM';
};

const getCellClass = (level: string) => ({
  'bg-green-500/20 text-green-400 border border-green-500/30': level === 'GOOD',
  'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30': level === 'MEDIUM',
  'bg-red-500/20 text-red-400 border border-red-500/30': level === 'POOR'
});

const getCellIcon = (level: string) => level === 'GOOD' ? '✓' : level === 'MEDIUM' ? '~' : '✗';
const getScoreLabel = (level: string) => level === 'GOOD' ? 'Добре' : level === 'MEDIUM' ? 'Середньо' : 'Слабко';
</script>
```

---

## 5. Next Steps for Execution
1. **Update `apps/api/.env`**: Run `node -e "console.log(require('bcrypt').hashSync('admin123', 10))"` and update `TEACHER_PASSWORD_HASH` to this value so you can easily log in.
2. **Setup Vue Router & Tailwind**: Ensure Vue router is configured. Move CSS from `pages/styles.css` into `apps/web/src/assets/tailwind.css` or equivalent.
3. **Build Vue Components**: Create the aforementioned components in `apps/web/src/components/teacher/`.
4. **Implement Backend Endpoints**: Add NestJS controllers and services to return mock or real DB data.
5. **Add WebSockets**: Use Socket.io with NestJS to stream `ActivityFeed` events.
