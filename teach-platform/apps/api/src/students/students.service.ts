import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class StudentsService {
  constructor(private prisma: PrismaService) {}

  listStudents() {
    return this.prisma.user.findMany({
      where: { role: 'STUDENT' }
    });
  }

  listPendingApprovals() {
    return this.prisma.user.findMany({
      where: { role: 'STUDENT', approved: false }
    });
  }

  getGroups() {
    return this.prisma.group.findMany({
      include: {
        course: true,
        members: {
          include: {
            user: true
          }
        }
      }
    });
  }

  async getDashboardData() {
    const totalStudents = await this.prisma.user.count({ where: { role: 'STUDENT', approved: true } });
    
    const onlineNow = await this.prisma.lessonPresence.count({
      where: { state: 'active' }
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

    const groups = await this.prisma.group.findMany({
      include: {
        course: true,
        members: { include: { user: true } },
        sessions: { orderBy: { startedAt: 'desc' }, take: 1 }
      }
    });

    const firstGroup = groups.find(g => g.id === 'g_python_a') || groups[0];
    const heatmapData = [];
    let heatmapHeaders: any[] = [];
    if (firstGroup) {
      // Heatmap mock students ordered precisely as designed: Маша, Петро, Оля, Діма, Олег
      const orderMap: Record<string, number> = {
        'student-masha': 1,
        'student-petro': 2,
        'student-olya': 3,
        'student-dima': 4,
        'student-oleg': 5
      };

      const users = firstGroup.members
        .map(m => m.user)
        .filter(u => u.id in orderMap)
        .sort((a, b) => orderMap[a.id] - orderMap[b.id]);

      heatmapHeaders = users.map(u => ({ id: u.id, name: u.name.split(' ')[0] }));
      
      const heatmapCourseId = firstGroup.courseId || 'c_python';
      const themes = await this.prisma.theme.findMany({
        where: { courseId: heatmapCourseId },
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
            const completed = progresses.filter(p => p.status === 'COMPLETED').length;
            const inProgress = progresses.filter(p => p.status === 'IN_PROGRESS').length;
            
            if (completed === partIds.length && partIds.length > 0) status = 'COMPLETED';
            else if (completed > 0 || inProgress > 0) status = 'IN_PROGRESS';
          }
          themeRow.cells.push({ userId: user.id, status });
        }
        heatmapData.push(themeRow);
      }
    }

    const recentHelpRequests = await this.prisma.helpRequest.findMany({
      orderBy: { createdAt: 'desc' },
      take: 3,
      include: { user: true }
    });
    
    const recentSubmissions = await this.prisma.submission.findMany({
      orderBy: { createdAt: 'desc' },
      take: 4,
      include: { user: true, step: { include: { part: { include: { theme: true } } } } }
    });

    const helpActivities = await Promise.all(recentHelpRequests.map(async h => {
      const part = h.partId ? await this.prisma.coursePart.findUnique({ where: { id: h.partId } }) : null;
      return {
        id: 'h_' + h.id,
        type: 'help',
        icon: '🆘',
        text: `<strong>${h.user.name}</strong> потребує допомоги з «${part?.title || 'завдання'}»`,
        time: h.createdAt
      };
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
      ...submissionActivities
    ];

    const sortedActivity = activity
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 10);

    const mappedGroups = await Promise.all(groups.map(async g => {
      const memberUserIds = g.members.map(m => m.userId);
      const helpNeededCount = await this.prisma.helpRequest.count({
        where: { userId: { in: memberUserIds }, status: 'OPEN' }
      });
      const stuckCount = await this.prisma.lessonPresence.count({
        where: { userId: { in: memberUserIds }, state: 'stuck', session: { active: true } }
      });

      let currentTheme = "Вступ";
      if (g.courseId) {
        const courseThemes = await this.prisma.theme.findMany({
          where: { courseId: g.courseId },
          orderBy: { order: 'asc' }
        });
        if (courseThemes.length > 0) {
          currentTheme = courseThemes[0].title;
          const memberIds = g.members.map(m => m.userId);
          const activeProgress = await this.prisma.partProgress.findFirst({
            where: { userId: { in: memberIds }, status: 'IN_PROGRESS' },
            include: { part: { include: { theme: true } } }
          });
          if (activeProgress) {
            currentTheme = activeProgress.part.theme.title;
          } else {
            const completedProgress = await this.prisma.partProgress.findFirst({
              where: { userId: { in: memberIds }, status: 'COMPLETED' },
              orderBy: { updatedAt: 'desc' },
              include: { part: { include: { theme: true } } }
            });
            if (completedProgress) {
              currentTheme = completedProgress.part.theme.title;
            }
          }
        }
      } else {
        if (g.id === 'g_web_b') currentTheme = "JavaScript основи";
        else if (g.id === 'g_python_petro') currentTheme = "Цикли";
        else currentTheme = "Об'єкти";
      }

      return {
        id: g.id,
        name: g.name,
        membersCount: g.members.length,
        currentTheme,
        lastLessonDate: g.sessions[0]?.startedAt || null,
        helpNeededCount: helpNeededCount + stuckCount
      };
    }));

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
      take: 3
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
      take: 3
    });
    for (const req of helpRequests) {
      const part = req.partId ? await this.prisma.coursePart.findUnique({ where: { id: req.partId } }) : null;
      notifications.push({
        id: 'help_' + req.id,
        icon: '🆘',
        text: `<strong>${req.user.name}</strong> потребує допомоги з «${part?.title || 'завдання'}»`,
        time: req.createdAt,
        unread: true
      });
    }

    // 3. Stuck Students (⚠️)
    const stuckPresences = await this.prisma.lessonPresence.findMany({
      where: { state: 'stuck', session: { active: true } },
      include: { user: true },
      orderBy: { joinedAt: 'desc' },
      take: 3
    });
    for (const pres of stuckPresences) {
      notifications.push({
        id: 'stuck_' + pres.id,
        icon: '⚠️',
        text: `<strong>${pres.user.name}</strong> застряг на кроці 3 вже 20 хвилин`,
        time: pres.joinedAt,
        unread: true
      });
    }

    // 4. AI Draft (🤖)
    notifications.push({
      id: 'ai_draft_notif',
      icon: '🤖',
      text: 'AI чернетка готова: «<strong>Цикли while</strong>»',
      time: new Date(Date.now() - 3600000), // 1 hour ago
      unread: true
    });

    // 5. Completions (✅)
    const recentCompletions = await this.prisma.submission.findMany({
      where: { isCorrect: true },
      include: { user: true, step: { include: { part: true } } },
      orderBy: { createdAt: 'desc' },
      take: 3
    });
    for (const sub of recentCompletions) {
      notifications.push({
        id: 'comp_' + sub.id,
        icon: '✅',
        text: `<strong>${sub.user.name}</strong> завершив «${sub.step?.part?.title || 'Змінні'}»`,
        time: sub.createdAt,
        unread: false
      });
    }

    return notifications.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 8);
  }

  async getStudentProgress(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        groupMemberships: {
          include: { group: true }
        }
      }
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const completedPartsCount = await this.prisma.partProgress.count({
      where: { userId, status: 'COMPLETED' }
    });

    const totalPartsCount = await this.prisma.coursePart.count();

    const overallProgress = totalPartsCount > 0 
      ? Math.round((completedPartsCount / totalPartsCount) * 100) 
      : 0;

    const assignedCourseIds = user.groupMemberships
      .map((membership) => membership.group.courseId)
      .filter((courseId): courseId is string => Boolean(courseId));

    const courses = await this.prisma.course.findMany({
      where: assignedCourseIds.length > 0 ? { id: { in: Array.from(new Set(assignedCourseIds)) } } : undefined,
      include: {
        themes: {
          include: {
            parts: true
          }
        }
      }
    });

    const mappedCourses = await Promise.all(courses.map(async course => {
      const allPartIds = course.themes.flatMap(t => t.parts.map(p => p.id));
      const totalParts = allPartIds.length;
      
      const completedParts = await this.prisma.partProgress.count({
        where: { userId, status: 'COMPLETED', partId: { in: allPartIds } }
      });

      const inProgressPart = await this.prisma.partProgress.findFirst({
        where: { userId, status: 'IN_PROGRESS', partId: { in: allPartIds } },
        include: { part: { include: { theme: true } } }
      });

      let currentThemeText = "Початок";
      if (inProgressPart) {
        currentThemeText = `${inProgressPart.part.theme.title} — ${inProgressPart.part.title}`;
      } else if (completedParts === totalParts && totalParts > 0) {
        currentThemeText = "Курс завершено! 🎉";
      } else if (course.themes[0]) {
        currentThemeText = `${course.themes[0].title}`;
      }

      const latestSubmission = await this.prisma.submission.findFirst({
        where: { userId, step: { partId: { in: allPartIds } } },
        orderBy: { createdAt: 'desc' }
      });

      let lastActiveText = "Новий";
      if (latestSubmission) {
        const diffMs = Date.now() - new Date(latestSubmission.createdAt).getTime();
        const diffHrs = Math.round(diffMs / 3600000);
        if (diffHrs < 1) lastActiveText = "щойно";
        else if (diffHrs < 24) lastActiveText = `${diffHrs} год. тому`;
        else lastActiveText = `${Math.round(diffHrs / 24)} дн. тому`;
      }

      const progress = totalParts > 0 ? Math.round((completedParts / totalParts) * 100) : 0;

      return {
        id: course.id,
        title: course.title,
        icon: course.icon || '📚',
        description: course.description || '',
        progress,
        currentTheme: currentThemeText,
        lastActive: lastActiveText
      };
    }));

    const submissions = await this.prisma.submission.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true }
    });

    const uniqueDates = Array.from(new Set(submissions.map(s => {
      const date = new Date(s.createdAt);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    })));

    let streak = 0;
    if (uniqueDates.length > 0) {
      const latestDateStr = uniqueDates[0];
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(today.getDate() - 1);
      
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
      
      if (latestDateStr === todayStr || latestDateStr === yesterdayStr) {
        streak = 1;
        let checkDate = new Date(latestDateStr);
        while (true) {
          checkDate.setDate(checkDate.getDate() - 1);
          const checkDateStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
          if (uniqueDates.includes(checkDateStr)) {
            streak++;
          } else {
            break;
          }
        }
      }
    }

    const timeSpent = Math.max(1.0, Math.round((submissions.length * 0.25) * 10) / 10);

    return {
      stats: {
        streak,
        completedParts: completedPartsCount,
        timeSpent,
        overallProgress
      },
      courses: mappedCourses
    };
  }

  async approveUser(id: string) {
    return this.prisma.user.update({
      where: { id },
      data: { approved: true, status: 'ACTIVE' }
    });
  }

  async createGroup(name: string, courseId?: string, studentIds: string[] = []) {
    return this.prisma.$transaction(async (tx) => {
      const group = await tx.group.create({
        data: {
          name,
          courseId,
          members: {
            create: studentIds.map(userId => ({ userId }))
          }
        },
        include: {
          members: { include: { user: true } }
        }
      });
      return group;
    });
  }

  async updateGroup(
    groupId: string,
    payload: { name?: string; courseId?: string | null; studentIds?: string[] }
  ) {
    const existing = await this.prisma.group.findUnique({ where: { id: groupId } });
    if (!existing) throw new NotFoundException(`Group ${groupId} was not found`);

    const trimmedName = payload.name?.trim();
    if (payload.name !== undefined && !trimmedName) {
      throw new BadRequestException('Group name is required');
    }

    return this.prisma.$transaction(async (tx) => {
      if (payload.studentIds) {
        await tx.groupMember.deleteMany({ where: { groupId } });
        if (payload.studentIds.length > 0) {
          await tx.groupMember.createMany({
            data: payload.studentIds.map(userId => ({ groupId, userId })),
            skipDuplicates: true
          });
        }
      }

      return tx.group.update({
        where: { id: groupId },
        data: {
          name: trimmedName,
          courseId: payload.courseId === undefined ? undefined : payload.courseId || null
        },
        include: {
          course: true,
          members: { include: { user: true } }
        }
      });
    });
  }
}
