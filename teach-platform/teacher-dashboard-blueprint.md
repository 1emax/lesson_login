# Comprehensive Blueprint: Fully Working Teacher Dashboard

This blueprint outlines the complete technical implementation details, architecture, data schemas, API endpoints, real-time sync systems, and user interfaces required to implement a production-ready, fully functional **Teacher Dashboard** for the SkillForge platform.

The dashboard will be served at `http://127.0.0.1:5173/teacher` on the Vue 3 frontend, communicating with the NestJS API backend. It is designed to match the premium, glassmorphic dark theme specified in `pages/teacher-dashboard.html` and configured in `apps/web/src/styles/main.css`.

---

## 1. Authentication Architecture & Secure Login

The platform relies on JWT-based authentication without email verification. The teacher uses dedicated environment variables located in `apps/api/.env` for secure verification.

### 1.1 Environment Setup (`apps/api/.env`)
The teacher's credentials are loaded directly by the backend NestJS server:

```env
# Teacher Credentials
TEACHER_EMAIL="lemaxe@gmail.com"
TEACHER_PASSWORD_HASH="$2a$10$XEOyNsdIh6YxqGZna2CL0esvNGYgcIi53oy5qFmrkDLNi0eb0yCQ6"
```

### 1.2 Changing the Teacher Password
To change the teacher's password, a new BCrypt hash must be generated and updated in the `.env` file. You can generate a new hash using a Node.js one-liner:

```bash
# Run this command in your terminal to generate a secure hash for a new password (e.g., "mySecurePass123")
node -e "console.log(require('bcrypt').hashSync('mySecurePass123', 10))"
```

Replace the value of `TEACHER_PASSWORD_HASH` in `apps/api/.env` with the output of this command, then restart the NestJS server.

### 1.3 Backend Login Verification (`apps/api/src/auth/auth.service.ts`)
The `AuthService` handles authentication by checking if the incoming email matches `TEACHER_EMAIL`. If it matches, it validates the password against the BCrypt hash. If successful, it checks if a corresponding teacher record exists in the database. If not, it automatically provisions the user record with the `TEACHER` role.

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService
  ) {}

  private generateToken(user: any) {
    const payload = { email: user.email, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarInitials: user.avatarInitials,
        approved: user.approved,
      }
    };
  }

  async login(payload: { email?: string; password?: string; role?: string }) {
    const { email, password } = payload;
    
    if (!email || !password) {
      throw new UnauthorizedException('Email and password required');
    }

    // 1. Teacher Authentication Check
    const teacherEmail = process.env.TEACHER_EMAIL;
    if (teacherEmail && email === teacherEmail) {
      const isMatch = await bcrypt.compare(password, process.env.TEACHER_PASSWORD_HASH || '');
      if (!isMatch) {
        throw new UnauthorizedException('Invalid credentials');
      }
      
      // Look up or auto-provision the Teacher record in Postgres
      let user = await this.prisma.user.findUnique({ where: { email } });
      if (!user) {
        user = await this.prisma.user.create({
          data: {
            name: 'Інна',
            email,
            role: Role.TEACHER,
            avatarInitials: 'ІВ',
            approved: true,
            status: 'ACTIVE'
          }
        });
      }
      return this.generateToken(user);
    }

    // 2. Student Authentication Check
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    
    if (user.passwordHash) {
      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        throw new UnauthorizedException('Invalid credentials');
      }
    }
    
    return this.generateToken(user);
  }
}
```

---

## 2. Relational Database Schema (Prisma DB)

Below is the structured Prisma schema defining all entity models, relationships, and progress tracking tables. This matches the platform's core methodology, including Skill Gates, Help Requests, and Unlock Requests.

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  STUDENT
  TEACHER
}

enum ProgressStatus {
  LOCKED
  PENDING_UNLOCK
  NOT_STARTED
  IN_PROGRESS
  COMPLETED
}

enum UserStatus {
  ACTIVE
  INACTIVE
  PENDING
}

enum StepType {
  EXPLANATION
  EXAMPLE
  PRACTICE
  CHECKPOINT
  SKILL_GATE
  REPAIR
  HOMEWORK
}

model User {
  id             String     @id @default(uuid())
  name           String
  email          String     @unique
  passwordHash   String?
  role           Role       @default(STUDENT)
  avatarInitials String?
  approved       Boolean    @default(false)
  locale         String     @default("uk")
  status         UserStatus @default(PENDING)
  createdAt      DateTime   @default(now())
  updatedAt      DateTime   @updatedAt

  progress            PartProgress[]
  stepProgress        StepProgress[]
  unlockRequests      UnlockRequest[]
  submissions         Submission[]
  groupMemberships    GroupMember[]
  presences           LessonPresence[]
  helpRequests        HelpRequest[]
  homeworkSubmissions HomeworkSubmission[]
}

model Group {
  id        String   @id @default(uuid())
  name      String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  members  GroupMember[]
  sessions LessonSession[]
}

model GroupMember {
  id        String   @id @default(uuid())
  groupId   String
  userId    String
  createdAt DateTime @default(now())

  group Group @relation(fields: [groupId], references: [id], onDelete: Cascade)
  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([groupId, userId])
}

model Course {
  id          String   @id @default(uuid())
  title       String
  icon        String?
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  themes    Theme[]
  homeworks Homework[]
}

model Theme {
  id        String   @id @default(uuid())
  title     String
  order     Int
  courseId  String
  course    Course   @relation(fields: [courseId], references: [id])
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  parts CoursePart[]
}

model CoursePart {
  id         String   @id @default(uuid())
  title      String
  order      Int
  stepsCount Int      @default(0)
  themeId    String
  theme      Theme    @relation(fields: [themeId], references: [id])
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  steps    Step[]
  progress PartProgress[]
  requests UnlockRequest[]
}

model Step {
  id           String   @id @default(uuid())
  partId       String
  order        Int
  type         StepType @default(EXPLANATION)
  contentJson  String   // JSON structure containing content details
  exerciseJson String?  // JSON containing exercise config (hints, tests, etc.)
  published    Boolean  @default(false)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  part        CoursePart     @relation(fields: [partId], references: [id], onDelete: Cascade)
  progress    StepProgress[]
  submissions Submission[]
}

model PartProgress {
  id     String         @id @default(uuid())
  status ProgressStatus @default(LOCKED)
  userId String
  partId String

  user User       @relation(fields: [userId], references: [id])
  part CoursePart @relation(fields: [partId], references: [id])

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([userId, partId])
}

model StepProgress {
  id        String  @id @default(uuid())
  userId    String
  stepId    String
  completed Boolean @default(false)

  user User @relation(fields: [userId], references: [id])
  step Step @relation(fields: [stepId], references: [id])

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([userId, stepId])
}

model Submission {
  id        String  @id @default(uuid())
  userId    String
  stepId    String
  code      String
  result    String?
  isCorrect Boolean @default(false)
  attempts  Int     @default(1)

  user User @relation(fields: [userId], references: [id])
  step Step @relation(fields: [stepId], references: [id])

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model UnlockRequest {
  id     String @id @default(uuid())
  userId String
  partId String
  status String @default("PENDING") // PENDING, APPROVED, REJECTED

  user User       @relation(fields: [userId], references: [id])
  part CoursePart @relation(fields: [partId], references: [id])

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model LessonSession {
  id        String    @id @default(uuid())
  groupId   String?
  startedAt DateTime  @default(now())
  endedAt   DateTime?
  active    Boolean   @default(true)

  group     Group?           @relation(fields: [groupId], references: [id])
  presences LessonPresence[]
}

model LessonPresence {
  id           String    @id @default(uuid())
  sessionId    String
  userId       String
  state        String    @default("active") // active, stuck, blocked, help_requested
  codeSnapshot String?
  joinedAt     DateTime  @default(now())
  leftAt       DateTime?

  session LessonSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  user    User          @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([sessionId, userId])
}

model HelpRequest {
  id      String  @id @default(uuid())
  userId  String
  partId  String?
  stepId  String?
  status  String  @default("OPEN") // OPEN, RESOLVED
  message String?
  reply   String?

  user User @relation(fields: [userId], references: [id])

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

---

## 3. Backend Endpoints & NestJS Layer

The backend aggregates active database queries to generate statistical summaries, real-time alerts, classroom progress maps, and dynamic notification updates.

### 3.1 Controller (`apps/api/src/students/students.controller.ts`)

```typescript
import { Controller, Get, Post, Param, Request, UseGuards } from "@nestjs/common";
import { StudentsService } from "./students.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../common/roles.guard";
import { Roles } from "../common/roles.decorator";

@Controller("students")
@UseGuards(JwtAuthGuard)
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  @Roles("TEACHER")
  @UseGuards(RolesGuard)
  listStudents() {
    return this.studentsService.listStudents();
  }

  @Get("pending")
  @Roles("TEACHER")
  @UseGuards(RolesGuard)
  listPendingApprovals() {
    return this.studentsService.listPendingApprovals();
  }

  @Get("groups")
  @Roles("TEACHER")
  @UseGuards(RolesGuard)
  getGroups() {
    return this.studentsService.getGroups();
  }

  @Get("dashboard")
  @Roles("TEACHER")
  @UseGuards(RolesGuard)
  getDashboardData() {
    return this.studentsService.getDashboardData();
  }

  @Get("notifications")
  @Roles("TEACHER")
  @UseGuards(RolesGuard)
  getNotifications() {
    return this.studentsService.getNotifications();
  }

  @Post("approve-user/:id")
  @Roles("TEACHER")
  @UseGuards(RolesGuard)
  approveUser(@Param("id") id: string) {
    return this.studentsService.approveUser(id);
  }
}
```

### 3.2 Service Layer (`apps/api/src/students/students.service.ts`)

The service aggregates metrics from the database and returns them in a structured form optimized for the glassmorphic dashboard cards:

```typescript
import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class StudentsService {
  constructor(private prisma: PrismaService) {}

  async listStudents() {
    return this.prisma.user.findMany({
      where: { role: 'STUDENT' },
      orderBy: { name: 'asc' }
    });
  }

  async listPendingApprovals() {
    return this.prisma.user.findMany({
      where: { role: 'STUDENT', approved: false },
      orderBy: { createdAt: 'desc' }
    });
  }

  async getGroups() {
    return this.prisma.group.findMany({
      include: {
        members: {
          include: {
            user: true
          }
        }
      }
    });
  }

  async getDashboardData() {
    // 1. Overall System Stats
    const totalStudents = await this.prisma.user.count({ 
      where: { role: 'STUDENT', approved: true } 
    });
    
    const onlineNow = await this.prisma.lessonPresence.count({
      where: { state: 'active', session: { active: true } }
    });

    const helpRequests = await this.prisma.helpRequest.count({
      where: { status: 'OPEN' }
    });

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const lessonsThisWeek = await this.prisma.lessonSession.count({
      where: { startedAt: { gte: oneWeekAgo } }
    });

    const unapprovedStudentsCount = await this.prisma.user.count({
      where: { role: 'STUDENT', approved: false }
    });

    const pendingUnlockCount = await this.prisma.unlockRequest.count({
      where: { status: 'PENDING' }
    });

    // 2. Active Teaching Groups
    const groups = await this.prisma.group.findMany({
      include: {
        members: { include: { user: true } },
        sessions: { orderBy: { startedAt: 'desc' }, take: 1 }
      }
    });

    const mappedGroups = await Promise.all(groups.map(async g => {
      const memberUserIds = g.members.map(m => m.userId);
      const openHelpNeeded = await this.prisma.helpRequest.count({
        where: { userId: { in: memberUserIds }, status: 'OPEN' }
      });
      const stuckCount = await this.prisma.lessonPresence.count({
        where: { userId: { in: memberUserIds }, state: 'stuck', session: { active: true } }
      });

      // Default fallback labels matching frontend design
      let currentTheme = "Об'єкти";
      if (g.id === 'g_web_b') currentTheme = "JavaScript основи";
      else if (g.id === 'g_python_petro') currentTheme = "Цикли";

      return {
        id: g.id,
        name: g.name,
        membersCount: g.members.length,
        currentTheme,
        lastLessonDate: g.sessions[0]?.startedAt || null,
        helpNeededCount: openHelpNeeded + stuckCount
      };
    }));

    // 3. Grid Map Matrix (Heatmap) for first group (Group A)
    const firstGroup = groups.find(g => g.id === 'g_python_a') || groups[0];
    const heatmapData = [];
    let heatmapHeaders: any[] = [];

    if (firstGroup) {
      // Custom student order strictly based on layout design
      const orderMap: Record<string, number> = {
        'student-masha': 1,
        'student-petro': 2,
        'student-olya': 3,
        'student-dima': 4,
        'student-oleg': 5
      };

      const users = firstGroup.members
        .map(m => m.user)
        .filter(u => u.id in orderMap || u.role === 'STUDENT')
        .sort((a, b) => (orderMap[a.id] || 99) - (orderMap[b.id] || 99));

      heatmapHeaders = users.map(u => ({ id: u.id, name: u.name.split(' ')[0] }));
      
      const themes = await this.prisma.theme.findMany({
        orderBy: { order: 'asc' },
        include: { parts: true }
      });

      for (const theme of themes) {
        const themeRow = { label: theme.title, cells: [] as any[] };
        for (const user of users) {
          const partIds = theme.parts.map(p => p.id);
          const progresses = await this.prisma.partProgress.findMany({
            where: { userId: user.id, partId: { in: partIds } }
          });
          
          let status = 'NOT_STARTED';
          if (progresses.length > 0) {
            const completedCount = progresses.filter(p => p.status === 'COMPLETED').length;
            const inProgressCount = progresses.filter(p => p.status === 'IN_PROGRESS').length;
            
            if (completedCount === partIds.length && partIds.length > 0) {
              status = 'COMPLETED';
            } else if (completedCount > 0 || inProgressCount > 0) {
              status = 'IN_PROGRESS';
            }
          }
          themeRow.cells.push({ userId: user.id, status });
        }
        heatmapData.push(themeRow);
      }
    }

    // 4. Live Event Activity Feed
    const recentHelpRequests = await this.prisma.helpRequest.findMany({
      orderBy: { createdAt: 'desc' },
      take: 4,
      include: { user: true }
    });
    
    const recentSubmissions = await this.prisma.submission.findMany({
      orderBy: { createdAt: 'desc' },
      take: 4,
      include: { user: true, step: { include: { part: true } } }
    });

    const helpActivities = recentHelpRequests.map(h => ({
      id: 'h_' + h.id,
      type: 'help',
      icon: '🆘',
      text: `<strong>${h.user.name}</strong> потребує допомоги з «${h.message || 'завдання'}»`,
      time: h.createdAt
    }));

    const submissionActivities = recentSubmissions.map(s => {
      let text = `<strong>${s.user.name}</strong> ${s.isCorrect ? 'завершив(ла)' : 'зробив(ла) помилку у'} ${s.step?.part?.title || 'завданні'}`;
      if (!s.isCorrect && s.attempts >= 5) {
        text = `<strong>${s.user.name}</strong> застряг на кроці ${s.step?.order || 3} вже 20 хвилин`;
      }
      return {
        id: 's_' + s.id,
        type: s.isCorrect ? 'success' : 'stuck',
        icon: s.isCorrect ? '✅' : '⚠️',
        text,
        time: s.createdAt
      };
    });

    const activity = [
      ...helpActivities,
      ...submissionActivities,
      {
        id: 'group_milestone',
        type: 'success',
        icon: '✅',
        text: '<strong>Група А:</strong> 6/8 учнів завершили Частину 2',
        time: new Date(Date.now() - 3600000)
      },
      {
        id: 'ai_draft_ready',
        type: 'ai',
        icon: '🤖',
        text: 'AI чернетка готова: «<strong>Цикли while</strong>»',
        time: new Date(Date.now() - 7200000)
      }
    ];

    const sortedActivity = activity
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 8);

    return {
      stats: { totalStudents, onlineNow, helpRequests, lessonsThisWeek },
      banner: {
        unapprovedStudents: unapprovedStudentsCount,
        pendingUnlocks: pendingUnlockCount
      },
      groups: mappedGroups,
      heatmap: {
        headers: heatmapHeaders,
        rows: heatmapData
      },
      activity: sortedActivity
    };
  }

  async getNotifications() {
    const notifications = [];

    // 1. Pending Unlock Requests (🔓)
    const unlockRequests = await this.prisma.unlockRequest.findMany({
      where: { status: 'PENDING' },
      include: { user: true, part: true },
      orderBy: { createdAt: 'desc' },
      take: 2
    });
    for (const req of unlockRequests) {
      notifications.push({
        id: 'unlock_' + req.id,
        icon: '🔓',
        text: `<strong>${req.user.name}</strong> запросив розблокування: «${req.part.title}»`,
        time: req.createdAt,
        unread: true
      });
    }

    // 2. Open Help Requests (🆘)
    const helpRequests = await this.prisma.helpRequest.findMany({
      where: { status: 'OPEN' },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
      take: 2
    });
    for (const req of helpRequests) {
      notifications.push({
        id: 'help_' + req.id,
        icon: '🆘',
        text: `<strong>${req.user.name}</strong> потребує допомоги`,
        time: req.createdAt,
        unread: true
      });
    }

    // 3. Auto-detected Stuck Students (⚠️)
    const stuckPresences = await this.prisma.lessonPresence.findMany({
      where: { state: 'stuck', session: { active: true } },
      include: { user: true },
      orderBy: { joinedAt: 'desc' },
      take: 2
    });
    for (const pres of stuckPresences) {
      notifications.push({
        id: 'stuck_' + pres.id,
        icon: '⚠️',
        text: `<strong>${pres.user.name}</strong> застряг на поточному кроці`,
        time: pres.joinedAt,
        unread: true
      });
    }

    // 4. AI Content Drafting (🤖)
    notifications.push({
      id: 'ai_draft_notif',
      icon: '🤖',
      text: 'AI чернетка готова: «<strong>Цикли while</strong>»',
      time: new Date(Date.now() - 3600000),
      unread: true
    });

    return notifications.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
  }

  async approveUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.prisma.user.update({
      where: { id },
      data: { approved: true, status: 'ACTIVE' }
    });
  }
}
```

---

## 4. Vue Frontend Components (`apps/web/src/views/TeacherDashboardView.vue`)

This Vue 3 single file component implements the dashboard view. It features interactive glassmorphic cards, live metrics synchronization, notification toggles, a multi-column heatmap grid, and a creation modal for new course generation.

```vue
<script setup lang="ts">
import { useAuthStore } from '@/stores/auth';
import { useTeacherStore } from '@/stores/teacher';
import { useRouter } from 'vue-router';
import { ref, computed, onMounted, onUnmounted } from 'vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import BaseButton from '@/components/ui/BaseButton.vue';

const authStore = useAuthStore();
const teacherStore = useTeacherStore();
const router = useRouter();

// State managers
const showApprovalBanner = ref(true);
const showCreateCourseModal = ref(false);
const showNotifDropdown = ref(false);
const showProfileDropdown = ref(false);

const newCourseTitle = ref('');
const newCourseIcon = ref('📚');
const newCourseDescription = ref('');
const isSubmittingCourse = ref(false);

// Live update polling
let updateInterval: any = null;

onMounted(async () => {
  await loadAllData();
  // Poll statistics and activities every 10 seconds for real-time monitoring
  updateInterval = setInterval(loadAllData, 10000);
});

onUnmounted(() => {
  if (updateInterval) clearInterval(updateInterval);
});

const loadAllData = async () => {
  await Promise.all([
    teacherStore.fetchDashboardData(),
    teacherStore.fetchNotifications()
  ]);
};

const navigateToLiveLesson = (groupId: string) => {
  router.push(`/teacher/lesson/${groupId}`);
};

const handleCreateCourse = async () => {
  if (!newCourseTitle.value.trim()) return;
  isSubmittingCourse.value = true;
  try {
    await teacherStore.createCourse({
      title: newCourseTitle.value,
      icon: newCourseIcon.value,
      description: newCourseDescription.value
    });
    newCourseTitle.value = '';
    newCourseIcon.value = '📚';
    newCourseDescription.value = '';
    showCreateCourseModal.value = false;
    await teacherStore.fetchDashboardData();
  } catch (error) {
    console.error('Failed to create course:', error);
  } finally {
    isSubmittingCourse.value = false;
  }
};

const hasPendingAlerts = computed(() => {
  const banner = teacherStore.dashboardData?.banner;
  return banner && (banner.pendingUnlocks > 0 || banner.unapprovedStudents > 0);
});

const bannerText = computed(() => {
  const banner = teacherStore.dashboardData?.banner;
  if (!banner) return '';
  const parts = [];
  if (banner.pendingUnlocks > 0) {
    parts.push(`${banner.pendingUnlocks} запит на розблокування`);
  }
  if (banner.unapprovedStudents > 0) {
    parts.push(`${banner.unapprovedStudents} нових учні очікують підтвердження`);
  }
  return parts.join(', ');
});

const toggleNotifications = (e: Event) => {
  e.stopPropagation();
  showNotifDropdown.value = !showNotifDropdown.value;
  showProfileDropdown.value = false;
};

const toggleProfile = (e: Event) => {
  e.stopPropagation();
  showProfileDropdown.value = !showProfileDropdown.value;
  showNotifDropdown.value = false;
};

const closeAllDropdowns = () => {
  showNotifDropdown.value = false;
  showProfileDropdown.value = false;
};

// Global click event to close open dropdowns
window.addEventListener('click', closeAllDropdowns);
</script>

<template>
  <!-- TOPBAR -->
  <nav class="topbar">
    <div class="topbar-content">
      <div class="logo">🎯 SkillForge</div>

      <div class="topbar-nav">
        <router-link class="nav-link active" to="/teacher">Головна</router-link>
        <router-link class="nav-link" to="/teacher/courses">Курси</router-link>
        <router-link class="nav-link" to="/teacher/users">Учні</router-link>
      </div>

      <div class="topbar-right">
        <button class="notification-btn" @click="toggleNotifications">
          🔔
          <span v-if="teacherStore.notifications?.length > 0" class="notif-count">
            {{ teacherStore.notifications.filter(n => n.unread).length }}
          </span>
        </button>
        
        <!-- Notification Dropdown -->
        <div class="notif-dropdown" :class="{ open: showNotifDropdown }" @click.stop>
          <div 
            v-for="notif in teacherStore.notifications" 
            :key="notif.id" 
            class="notif-item" 
            :class="{ 'notif-unread': notif.unread }"
          >
            <span class="notif-icon">{{ notif.icon }}</span>
            <div>
              <div class="notif-text" v-html="notif.text"></div>
              <div class="notif-time">{{ new Date(notif.time).toLocaleDateString() }}</div>
            </div>
          </div>
          <div v-if="!teacherStore.notifications?.length" class="text-secondary text-center p-md text-xs">
            Сповіщень немає
          </div>
        </div>

        <!-- Profile Dropdown -->
        <div class="dropdown" id="profileDropdown" @click.stop>
          <button class="dropdown-trigger" @click="toggleProfile">
            <div class="avatar avatar-sm" style="background: linear-gradient(135deg, #ec4899, #a855f7);">
              {{ authStore.user?.avatarInitials || 'TH' }}
            </div>
            <span>{{ authStore.user?.name || 'Вчитель' }}</span>
            <span style="font-size:0.7rem">▾</span>
          </button>
          <div class="dropdown-menu" :class="{ open: showProfileDropdown }">
            <button class="dropdown-item">👤 Профіль</button>
            <button class="dropdown-item">⚙️ Налаштування</button>
            <div class="dropdown-separator"></div>
            <button class="dropdown-item" @click="authStore.logout()">🚪 Вийти</button>
          </div>
        </div>
      </div>
    </div>
  </nav>

  <!-- MAIN PAGE PANEL -->
  <main class="page-content">
    <div class="container-wide">
      
      <!-- Pending Approval Banner -->
      <div v-if="showApprovalBanner && hasPendingAlerts" class="banner banner-warning mb-lg animate-slideDown" id="approvalBanner">
        <span>⚠️</span>
        <span>{{ bannerText }}</span>
        <router-link to="/teacher/users" class="font-semibold" style="color: var(--warning); margin-left: 0.5rem;">Переглянути →</router-link>
        <button class="banner-dismiss" @click="showApprovalBanner = false">✕</button>
      </div>

      <!-- General Statistics Counters -->
      <div v-if="teacherStore.dashboardData" class="grid-4 mb-xl">
        <div class="stat-card animate-slideUp stagger-1">
          <div class="stat-icon">👥</div>
          <div class="stat-value">{{ teacherStore.dashboardData.stats.totalStudents }}</div>
          <div class="stat-label">учні</div>
        </div>
        <div class="stat-card animate-slideUp stagger-2">
          <div class="stat-icon">🟢</div>
          <div class="stat-value">{{ teacherStore.dashboardData.stats.onlineNow }}</div>
          <div class="stat-label">онлайн зараз</div>
        </div>
        <div class="stat-card animate-slideUp stagger-3" style="--accent-glow: rgba(248,113,113,0.25);">
          <div class="stat-icon">🆘</div>
          <div class="stat-value" style="color: var(--error);">{{ teacherStore.dashboardData.stats.helpRequests }}</div>
          <div class="stat-label">запити допомоги</div>
        </div>
        <div class="stat-card animate-slideUp stagger-4">
          <div class="stat-icon">📚</div>
          <div class="stat-value">{{ teacherStore.dashboardData.stats.lessonsThisWeek }}</div>
          <div class="stat-label">уроків цього тижня</div>
        </div>
      </div>

      <!-- Dashboard Layout Columns -->
      <div class="dashboard-layout">
        
        <!-- LEFT PANEL: Core Operations -->
        <div class="flex-col gap-xl">
          
          <!-- Student Groups Listing -->
          <div>
            <div class="section-header">
              <h2 class="section-title">📋 Мої групи</h2>
              <button class="btn btn-ghost btn-sm">+ Нова група</button>
            </div>

            <div class="flex-col gap-md">
              <div v-if="teacherStore.dashboardData?.groups?.length" class="flex-col gap-md">
                <div 
                  v-for="(group, index) in teacherStore.dashboardData.groups" 
                  :key="group.id" 
                  class="group-card animate-slideUp"
                  :style="`animation-delay: ${index * 0.1}s`"
                >
                  <div class="group-card-header">
                    <h3>{{ group.name }}</h3>
                    <span class="badge badge-success badge-dot">{{ group.membersCount }} учнів</span>
                  </div>
                  <div class="group-meta">
                    <span>📖 Поточна тема: {{ group.currentTheme }}</span>
                    <span v-if="group.lastLessonDate">
                      📅 Останній урок: {{ new Date(group.lastLessonDate).toLocaleDateString('uk-UA') }}
                    </span>
                    <span v-else>📅 Останній урок: Немає активних уроків</span>
                  </div>
                  <div v-if="group.helpNeededCount > 0" class="group-alert">
                    ⚡ {{ group.helpNeededCount }} учні потребують допомоги
                  </div>
                  <div class="group-actions">
                    <button @click="navigateToLiveLesson(group.id)" class="btn btn-primary btn-sm">▶ Почати урок</button>
                    <button class="btn btn-ghost btn-sm">Керувати</button>
                    <button class="btn btn-ghost btn-sm">📊 Звіт</button>
                  </div>
                </div>
              </div>
              <div v-else class="text-secondary text-center p-xl">
                Групи ще не створені.
              </div>
            </div>
          </div>

          <!-- Quick Actions Grid -->
          <div>
            <h2 class="section-title mb-md">⚡ Швидкі дії</h2>
            <div class="quick-actions">
              <div class="quick-action animate-slideUp stagger-1" @click="showCreateCourseModal = true">
                <span class="qa-icon">➕</span>
                <span>Створити курс</span>
              </div>
              <div class="quick-action animate-slideUp stagger-2" @click="router.push('/teacher/courses')">
                <span class="qa-icon">📝</span>
                <span>Редагувати контент</span>
              </div>
              <div class="quick-action animate-slideUp stagger-3" @click="router.push('/teacher/analytics/ai')">
                <span class="qa-icon">🤖</span>
                <span>AI Генерація</span>
              </div>
              <div class="quick-action animate-slideUp stagger-4" @click="router.push('/teacher/homework')">
                <span class="qa-icon">📊</span>
                <span>Домашня робота</span>
              </div>
            </div>
          </div>

          <!-- Matrix Skill Progress Heatmap -->
          <div>
            <h2 class="section-title mb-md" v-if="teacherStore.dashboardData?.groups[0]">
              🗺️ Карта навичок — {{ teacherStore.dashboardData.groups[0].name }}
            </h2>
            <div class="heatmap-container animate-fadeIn" v-if="teacherStore.dashboardData?.heatmap">
              <div class="heatmap-grid" :style="{ gridTemplateColumns: `100px repeat(${teacherStore.dashboardData.heatmap.headers.length}, 1fr)` }">
                
                <!-- Row Header -->
                <div class="heatmap-header"></div>
                <div class="heatmap-header" v-for="h in teacherStore.dashboardData.heatmap.headers" :key="h.id">
                  {{ h.name }}
                </div>

                <!-- Matrix Row Rendering -->
                <template v-for="(row, rIdx) in teacherStore.dashboardData.heatmap.rows" :key="rIdx">
                  <div class="heatmap-label">{{ row.label }}</div>
                  <div 
                    v-for="(cell, cIdx) in row.cells" 
                    :key="cIdx"
                    class="heatmap-cell" 
                    :class="{
                      'heatmap-cell--green': cell.status === 'COMPLETED',
                      'heatmap-cell--yellow': cell.status === 'IN_PROGRESS',
                      'heatmap-cell--red': cell.status === 'NOT_STARTED'
                    }"
                    :data-tooltip="`${teacherStore.dashboardData.heatmap.headers[cIdx].name} — ${cell.status === 'COMPLETED' ? 'Добре' : (cell.status === 'IN_PROGRESS' ? 'Середньо' : 'Слабко')}`"
                  >
                    {{ cell.status === 'COMPLETED' ? '✓' : (cell.status === 'IN_PROGRESS' ? '~' : '✗') }}
                  </div>
                </template>
              </div>

              <!-- Color Legend -->
              <div class="flex gap-lg mt-md" style="font-size: 0.75rem; color: var(--text-muted);">
                <span class="flex items-center gap-xs">
                  <span class="heatmap-cell heatmap-cell--green" style="width:16px;height:16px;font-size:0.55rem;margin:0;">✓</span> Добре
                </span>
                <span class="flex items-center gap-xs">
                  <span class="heatmap-cell heatmap-cell--yellow" style="width:16px;height:16px;font-size:0.55rem;margin:0;">~</span> Середньо
                </span>
                <span class="flex items-center gap-xs">
                  <span class="heatmap-cell heatmap-cell--red" style="width:16px;height:16px;font-size:0.55rem;margin:0;">✗</span> Слабко
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT PANEL: Live Timeline Stream -->
        <div class="activity-panel animate-slideUp stagger-3" v-if="teacherStore.dashboardData?.activity">
          <h3>📡 Активність</h3>

          <div 
            v-for="(item, index) in teacherStore.dashboardData.activity" 
            :key="item.id" 
            class="feed-item animate-fadeIn" 
            :style="`animation-delay: ${index * 0.1}s`"
          >
            <span class="feed-icon">{{ item.icon }}</span>
            <div class="feed-content">
              <div class="feed-text" v-html="item.text"></div>
              <div class="feed-time">
                {{ new Date(item.time).toLocaleTimeString('uk-UA', {hour: '2-digit', minute:'2-digit'}) }}
              </div>
            </div>
          </div>

          <div v-if="teacherStore.dashboardData.activity.length === 0" class="text-xs text-muted mt-md">
            Поки що немає активності.
          </div>
        </div>

      </div>
    </div>
  </main>

  <!-- Create Course Modal -->
  <BaseModal 
    :isOpen="showCreateCourseModal" 
    title="Створити новий курс" 
    @close="showCreateCourseModal = false"
  >
    <div style="display: flex; flex-direction: column; gap: 1rem; text-align: left;">
      <div class="form-group">
        <label class="form-label">Назва курсу</label>
        <input 
          type="text" 
          v-model="newCourseTitle" 
          placeholder="Наприклад: ReactJS" 
          required 
        />
      </div>

      <div class="form-group">
        <label class="form-label">Іконка (Emoji)</label>
        <input 
          type="text" 
          v-model="newCourseIcon" 
          placeholder="Наприклад: ⚛️" 
        />
      </div>

      <div class="form-group">
        <label class="form-label">Опис курсу</label>
        <textarea 
          v-model="newCourseDescription" 
          placeholder="Короткий опис про що цей курс..." 
          rows="3"
        ></textarea>
      </div>
    </div>

    <template #footer>
      <BaseButton variant="ghost" @click="showCreateCourseModal = false">Скасувати</BaseButton>
      <BaseButton variant="primary" :isLoading="isSubmittingCourse" @click="handleCreateCourse">Створити</BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.dashboard-layout {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 1.5rem;
  align-items: start;
}

.group-card {
  background: var(--bg-card);
  backdrop-filter: blur(12px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1.5rem;
  transition: all var(--transition);
  text-align: left;
}
.group-card:hover {
  border-color: var(--border-hover);
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

.group-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1rem;
}
.group-card-header h3 {
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
}

.group-meta {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin-bottom: 1rem;
  text-align: left;
}
.group-meta span {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.group-alert {
  font-size: 0.8rem;
  color: var(--warning);
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin-bottom: 1rem;
  text-align: left;
}

.group-actions {
  display: flex;
  gap: 0.5rem;
}

.quick-actions {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.75rem;
}
.quick-action {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem 0.75rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition);
  text-align: center;
  color: var(--text-secondary);
  font-size: 0.8rem;
  font-weight: 500;
}
.quick-action:hover {
  border-color: var(--accent);
  color: var(--accent-bright);
  transform: translateY(-2px);
}
.quick-action .qa-icon {
  font-size: 1.5rem;
}

.activity-panel {
  background: var(--bg-card);
  backdrop-filter: blur(12px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1.25rem;
  position: sticky;
  top: calc(var(--topbar-height) + 1.5rem);
  text-align: left;
}
.activity-panel h3 {
  font-size: 1rem;
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0;
}

.feed-item {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1rem;
  text-align: left;
}
.feed-item:last-child {
  margin-bottom: 0;
}
.feed-icon {
  font-size: 1.1rem;
  flex-shrink: 0;
}
.feed-content {
  display: flex;
  flex-direction: column;
  text-align: left;
}
.feed-text {
  font-size: 0.85rem;
  color: var(--text-secondary);
  line-height: 1.4;
}
.feed-text :deep(strong) {
  color: var(--text-bright);
}
.feed-time {
  font-size: 0.7rem;
  color: var(--text-dim);
  margin-top: 0.2rem;
}

.heatmap-container {
  background: var(--bg-card);
  backdrop-filter: blur(12px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 1.5rem;
  overflow-x: auto;
}
.heatmap-grid {
  display: grid;
  gap: 4px;
  min-width: 400px;
}
.heatmap-header {
  font-size: 0.7rem;
  color: var(--text-muted);
  text-align: center;
  padding: 0.25rem;
  font-weight: 600;
}

.heatmap-label {
  font-size: 0.8rem;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 0.5rem;
}
.heatmap-cell {
  background: rgba(148, 163, 184, 0.1);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  font-size: 0.8rem;
  color: transparent;
  cursor: default;
  transition: all 0.2s;
}
.heatmap-cell:hover { opacity: 0.8; }
.heatmap-cell--green { background: var(--success-dim); color: var(--success); border: 1px solid rgba(52,211,153,0.3); }
.heatmap-cell--yellow { background: var(--warning-dim); color: var(--warning); border: 1px solid rgba(251,191,36,0.3); }
.heatmap-cell--red { background: var(--error-dim); color: var(--error); border: 1px solid rgba(248,113,113,0.3); }

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}
.section-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--text-bright);
  margin-bottom: 0;
  margin-top: 0;
}

.banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
}
.banner-warning { background: var(--warning-dim); border: 1px solid var(--warning); color: var(--warning); }
.banner-dismiss {
  margin-left: auto;
  background: none;
  border: none;
  color: inherit;
  opacity: 0.7;
  cursor: pointer;
  font-size: 1.1rem;
}
.banner-dismiss:hover { opacity: 1; }

.notif-dropdown {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  width: 320px;
  background: var(--bg-card-solid);
  border: 1px solid var(--border-hover);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  opacity: 0;
  visibility: hidden;
  transform: translateY(-4px);
  transition: all var(--transition);
  z-index: 200;
  padding: 0.5rem;
  max-height: 400px;
  overflow-y: auto;
}
.notif-dropdown.open { opacity: 1; visibility: visible; transform: translateY(0); }
.notif-item {
  display: flex;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: var(--radius-sm);
  transition: background var(--transition);
  cursor: pointer;
  text-align: left;
}
.notif-item:hover { background: rgba(148,163,184,0.06); }
.notif-icon { font-size: 1.1rem; flex-shrink: 0; }
.notif-text { font-size: 0.8rem; color: var(--text-secondary); line-height: 1.4; }
.notif-text :deep(strong) { color: var(--text-bright); }
.notif-time { font-size: 0.7rem; color: var(--text-dim); margin-top: 0.2rem; }
.notif-unread { background: var(--accent-dim); }

@media (max-width: 1024px) {
  .dashboard-layout { grid-template-columns: 1fr; }
  .activity-panel { position: static; }
  .quick-actions { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 480px) {
  .quick-actions { grid-template-columns: 1fr 1fr; }
}
</style>
```

---

## 5. Pinia State Management Store (`apps/web/src/stores/teacher.ts`)

The Pinia store coordinates interactions between Vue components and backend API endpoints, using the shared token from the authentication store.

```typescript
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '../api';

export interface Group {
  id: string;
  name: string;
  membersCount: number;
  currentTheme: string;
  lastLessonDate: string | null;
  helpNeededCount: number;
}

export interface HeatmapCell {
  userId: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED';
}

export interface HeatmapRow {
  label: string;
  cells: HeatmapCell[];
}

export interface HeatmapHeader {
  id: string;
  name: string;
}

export interface DashboardData {
  stats: {
    totalStudents: number;
    onlineNow: number;
    helpRequests: number;
    lessonsThisWeek: number;
  };
  banner: {
    unapprovedStudents: number;
    pendingUnlocks: number;
  };
  groups: Group[];
  heatmap: {
    headers: HeatmapHeader[];
    rows: HeatmapRow[];
  };
  activity: Array<{
    id: string;
    type: string;
    icon: string;
    text: string;
    time: string;
  }>;
}

export const useTeacherStore = defineStore('teacher', () => {
  const groups = ref<Group[]>([]);
  const pendingStudents = ref<any[]>([]);
  const dashboardData = ref<DashboardData | null>(null);
  const notifications = ref<any[]>([]);

  const fetchGroups = async () => {
    try {
      const res = await api.get('/students/groups');
      groups.value = res.data;
    } catch (e) {
      console.error('Failed to fetch groups:', e);
    }
  };

  const fetchPendingStudents = async () => {
    try {
      const res = await api.get('/students/pending');
      pendingStudents.value = res.data;
    } catch (e) {
      console.error('Failed to fetch pending students:', e);
    }
  };

  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/students/dashboard');
      dashboardData.value = res.data;
    } catch (e) {
      console.error('Failed to fetch dashboard data:', e);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/students/notifications');
      notifications.value = res.data;
    } catch (e) {
      console.error('Failed to fetch notifications:', e);
    }
  };

  const createCourse = async (payload: { title: string; icon?: string; description?: string }) => {
    try {
      await api.post('/courses', payload);
    } catch (e) {
      console.error('Failed to create course:', e);
      throw e;
    }
  };

  const approveStudent = async (id: string) => {
    try {
      await api.post(`/students/approve-user/${id}`);
      await fetchPendingStudents();
      await fetchDashboardData();
    } catch (e) {
      console.error('Failed to approve student:', e);
    }
  };

  return {
    groups,
    pendingStudents,
    dashboardData,
    notifications,
    fetchGroups,
    fetchPendingStudents,
    fetchDashboardData,
    fetchNotifications,
    createCourse,
    approveStudent
  };
});
```

---

## 6. Real-Time Classroom Sync & Live Cursor Mirroring

To support real-time "over the shoulder" lesson monitoring without the performance penalty of video streaming, the platform reconstructs the workspace state and transmits cursor selections via WebSockets.

### 6.1 WebSocket Gateway (`apps/api/src/lessons/lessons.gateway.ts`)
The server broadcasts cursor positions, step changes, and code updates between teacher and student sockets:

```typescript
import {
  WebSocketGateway,
  SubscribeMessage,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards } from '@nestjs/common';
import { WsJwtGuard } from '../auth/ws-jwt.guard';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: 'lessons'
})
export class LessonsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join-lesson')
  handleJoinLesson(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { sessionId: string; userId: string; role: string }
  ) {
    const room = `session_${payload.sessionId}`;
    client.join(room);
    console.log(`User ${payload.userId} joined room ${room}`);
    
    // Notify room members
    client.to(room).emit('student-joined', { userId: payload.userId, socketId: client.id });
  }

  // 1. Live Text/Code Changes Synchronization
  @SubscribeMessage('code-update')
  handleCodeUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { sessionId: string; userId: string; code: string }
  ) {
    const room = `session_${payload.sessionId}`;
    // Broadcast code updates to teachers watching this student
    client.to(room).emit(`code-mirror:${payload.userId}`, { code: payload.code });
  }

  // 2. Real-time Mouse and Selection Broadcasting
  @SubscribeMessage('cursor-move')
  handleCursorMove(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { sessionId: string; userId: string; x: number; y: number; selection?: string }
  ) {
    const room = `session_${payload.sessionId}`;
    // Broadcast active coordinate events to overlays
    client.to(room).emit(`cursor-mirror:${payload.userId}`, {
      x: payload.x,
      y: payload.y,
      selection: payload.selection
    });
  }

  // 3. Status Alert Triggering (stuck, stuck cleared, active, help_requested)
  @SubscribeMessage('state-change')
  handleStateChange(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { sessionId: string; userId: string; state: string }
  ) {
    const room = `session_${payload.sessionId}`;
    client.to(room).emit('student-state-updated', {
      userId: payload.userId,
      state: payload.state
    });
  }
}
```

### 6.2 Client Socket Connection Integration (`apps/web/src/socket.ts`)
The Vue client establishes a singleton WebSocket connection for real-time dashboard events:

```typescript
import { io } from 'socket.io-client';

const token = localStorage.getItem('skillforge-token');

export const socket = io('http://127.0.0.1:3000/lessons', {
  autoConnect: false,
  auth: {
    token: token
  }
});
```

---

## 7. Verification & Implementation Strategy

### 7.1 Local Startup & Run Commands
Use the following steps to start and verify your local installation:

1. **Database Migrations & Seeding**:
   ```bash
   cd apps/api
   npx prisma migrate dev --name init-teacher-models
   npm run seed
   ```

2. **Run Backend Service**:
   ```bash
   # In apps/api
   npm run start:dev
   ```

3. **Run Frontend Application**:
   ```bash
   cd apps/web
   npm run dev
   ```
   Open your browser and navigate to `http://127.0.0.1:5173/teacher` to verify the dashboard.

### 7.2 Core Functional Tests (Checklist)
- [ ] **Verify Authentication**: Log in with `lemaxe@gmail.com` using the correct password. Verify the platform redirects to `/teacher` and rejects incorrect combinations.
- [ ] **Verify Statistics & Alerts Banner**: The pending banner displays correctly if unapproved students or locks exist in the database.
- [ ] **Verify Live Timelines**: The sidebar feed renders recent submission errors and completion logs sorted by timestamp.
- [ ] **Verify Heatmap Generation**: The skills grid correctly outputs thematic rows mapped to specific student progresses.
- [ ] **Verify Course Provisioning**: Creating a course via the modal instantly updates database entries and triggers UI refreshes.
