import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

interface CreateHomeworkDto {
  title: string;
  courseId: string;
  deadline?: string;
  tasksJson: string;
}

@Injectable()
export class HomeworkService {
  constructor(private prisma: PrismaService) {}

  async createDraftForGroup(groupId: string) {
    const group = await this.prisma.group.findUnique({
      where: { id: groupId },
      include: {
        course: true,
        members: {
          include: {
            user: {
              select: { id: true, name: true, avatarInitials: true }
            }
          }
        },
        sessions: {
          orderBy: { startedAt: 'desc' },
          take: 1,
          include: {
            presences: {
              include: {
                user: {
                  select: { id: true, name: true, avatarInitials: true }
                }
              }
            }
          }
        }
      }
    });

    if (!group) {
      throw new NotFoundException(`Group ${groupId} was not found`);
    }

    const memberIds = group.members.map(member => member.userId);
    const latestSession = group.sessions[0] || null;
    const recentSubmissions = await this.prisma.submission.findMany({
      where: { userId: { in: memberIds } },
      include: {
        user: { select: { id: true, name: true, avatarInitials: true } },
        step: { include: { part: { include: { theme: true } } } }
      },
      orderBy: { createdAt: 'desc' },
      take: 12
    });

    const openHelpRequests = await this.prisma.helpRequest.findMany({
      where: { userId: { in: memberIds }, status: 'OPEN' },
      include: {
        user: { select: { id: true, name: true, avatarInitials: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 8
    });

    const activeCount = latestSession?.presences.filter(presence => presence.state !== 'idle').length || 0;
    const stuckPresences = latestSession?.presences.filter(presence => presence.state === 'stuck' || presence.state === 'help_requested') || [];
    const failedSubmissions = recentSubmissions.filter(submission => !submission.isCorrect);
    const completedSubmissions = recentSubmissions.filter(submission => submission.isCorrect);
    const studentsWithRecentSuccess = new Set(completedSubmissions.map(submission => submission.userId));
    const firstCourseTheme = await this.prisma.theme.findFirst({
      where: { courseId: group.courseId || undefined },
      orderBy: { order: 'asc' }
    });
    const currentTopic = recentSubmissions[0]?.step?.part?.theme?.title || firstCourseTheme?.title || 'Поточна тема';
    const currentPart = recentSubmissions[0]?.step?.part?.title || 'Практика';

    const errorPatterns = this.buildErrorPatterns([
      ...failedSubmissions.map(submission => submission.result || ''),
      ...openHelpRequests.map(request => request.message || '')
    ]);

    const strugglingStudents = this.buildStrugglingStudents(group.members, stuckPresences, failedSubmissions, openHelpRequests);
    const isPython = group.courseId === 'c_python';
    const groupTasks = this.buildGroupTasks(isPython);
    const individualTasks = strugglingStudents.slice(0, 3).map((student, index) => this.buildIndividualTask(student, isPython, index + 1));
    const deadline = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

    return {
      group: {
        id: group.id,
        name: group.name,
        courseId: group.courseId,
        courseTitle: group.course?.title || 'Курс',
        courseIcon: group.course?.icon || '📚'
      },
      lesson: {
        id: latestSession?.id || null,
        startedAt: latestSession?.startedAt || null,
        topic: currentTopic,
        partTitle: currentPart,
        covered: isPython
          ? ['словник', 'ключ', 'значення', 'читання значення через ключ']
          : ["об'єкт", 'поле', 'читання поля', 'console.log'],
        notCovered: isPython ? ['вкладені словники', 'списки словників'] : ['методи', "масив об'єктів"],
        durationMinutes: latestSession ? Math.max(1, Math.round((Date.now() - latestSession.startedAt.getTime()) / 60000)) : 0,
        studentsCount: group.members.length,
        activeCount,
        passRate: group.members.length > 0 ? Math.round((studentsWithRecentSuccess.size / group.members.length) * 100) : 0,
        errorPatterns,
        strugglingStudents
      },
      draft: {
        title: `Домашнє завдання: ${currentPart}`,
        deadline: deadline.toISOString(),
        groupTasks,
        individualTasks
      }
    };
  }

  async createHomework(dto: CreateHomeworkDto) {
    return this.prisma.homework.create({
      data: {
        title: dto.title,
        courseId: dto.courseId,
        deadline: dto.deadline ? new Date(dto.deadline) : null,
        tasksJson: dto.tasksJson,
      },
    });
  }

  async listHomeworkForCourse(courseId: string) {
    return this.prisma.homework.findMany({
      where: { courseId },
      include: { submissions: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listHomeworkForStudent(userId: string) {
    const memberships = await this.prisma.groupMember.findMany({
      where: { userId },
      include: { group: true }
    });

    const courseIds = memberships
      .map((membership) => membership.group.courseId)
      .filter((courseId): courseId is string => Boolean(courseId));

    const homeworks = await this.prisma.homework.findMany({
      where: { courseId: { in: Array.from(new Set(courseIds)) } },
      include: {
        submissions: {
          where: { userId }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return homeworks.map(homework => ({
      ...homework,
      tasksJson: this.filterTasksForStudent(homework.tasksJson, userId)
    }));
  }

  async submitHomework(homeworkId: string, userId: string, answersJson: string, score?: number) {
    if (!answersJson) {
      throw new BadRequestException('answersJson is required');
    }

    const homework = await this.prisma.homework.findUnique({
      where: { id: homeworkId },
      select: { courseId: true }
    });

    if (!homework) {
      throw new NotFoundException(`Homework ${homeworkId} was not found`);
    }

    const membership = await this.prisma.groupMember.findFirst({
      where: {
        userId,
        group: { courseId: homework.courseId }
      },
      select: { id: true }
    });

    if (!membership) {
      throw new ForbiddenException('Student is not assigned to this homework course');
    }

    return this.prisma.homeworkSubmission.upsert({
      where: {
        homeworkId_userId: { homeworkId, userId }
      },
      update: {
        answersJson,
        score
      },
      create: {
        homeworkId,
        userId,
        answersJson,
        score
      }
    });
  }

  private buildErrorPatterns(messages: string[]) {
    const counts = new Map<string, number>();

    for (const raw of messages) {
      const message = raw.toLowerCase();
      let label = 'потрібна ручна перевірка';
      if (message.includes('comma') || message.includes('ком')) label = 'пропущений розділювач';
      else if (message.includes('undefined') || message.includes('not defined')) label = 'назва не визначена';
      else if (message.includes('syntax') || message.includes('invalid')) label = 'синтаксична помилка';
      else if (message.includes('key') || message.includes('ключ')) label = 'читання ключа/поля';

      counts.set(label, (counts.get(label) || 0) + 1);
    }

    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }

  private filterTasksForStudent(tasksJson: string, userId: string) {
    try {
      const tasks = JSON.parse(tasksJson || '[]');
      if (!Array.isArray(tasks)) return '[]';

      return JSON.stringify(
        tasks.filter((task: { studentId?: string }) => !task.studentId || task.studentId === userId)
      );
    } catch {
      return '[]';
    }
  }

  private buildStrugglingStudents(members: any[], stuckPresences: any[], failedSubmissions: any[], helpRequests: any[]) {
    const byUser = new Map<string, any>();

    for (const presence of stuckPresences) {
      byUser.set(presence.userId, {
        id: presence.userId,
        name: presence.user.name,
        avatarInitials: presence.user.avatarInitials,
        concept: presence.state === 'help_requested' ? 'потрібна допомога' : 'застряг на кроці',
        reason: presence.state
      });
    }

    for (const request of helpRequests) {
      byUser.set(request.userId, {
        id: request.userId,
        name: request.user.name,
        avatarInitials: request.user.avatarInitials,
        concept: request.message || 'запит допомоги',
        reason: 'help_request'
      });
    }

    for (const submission of failedSubmissions.filter(item => item.attempts >= 3)) {
      byUser.set(submission.userId, {
        id: submission.userId,
        name: submission.user.name,
        avatarInitials: submission.user.avatarInitials,
        concept: submission.step?.part?.title || 'практика',
        reason: `${submission.attempts} спроб`
      });
    }

    if (byUser.size === 0 && members[0]) {
      const member = members[0];
      byUser.set(member.userId, {
        id: member.userId,
        name: member.user.name,
        avatarInitials: member.user.avatarInitials,
        concept: 'закріплення теми',
        reason: 'профілактична практика'
      });
    }

    return Array.from(byUser.values());
  }

  private buildGroupTasks(isPython: boolean) {
    if (isPython) {
      return [
        {
          id: 'group-1',
          layer: 'A',
          type: 'predict_output',
          title: 'Передбач значення',
          prompt: 'Що виведе цей код?',
          code: 'user = {\"name\": \"Діма\", \"age\": 15, \"city\": \"Київ\"}\\nprint(user[\"city\"])',
          answer: 'Київ'
        },
        {
          id: 'group-2',
          layer: 'A',
          type: 'fix_bug',
          title: 'Знайди помилку',
          prompt: 'Знайди і виправ помилку у словнику.',
          code: 'cat = {\\n  \"name\": \"Мурка\"\\n  \"age\": 4\\n}\\nprint(cat[\"name\"])',
          answer: 'Потрібна кома після \"Мурка\".'
        },
        {
          id: 'group-3',
          layer: 'B',
          type: 'code_write',
          title: 'Створи словник',
          prompt: 'Створи словник phone з ключами brand, model, price і виведи model.',
          code: 'phone = {\\n  \\n}\\nprint(phone[\"model\"])',
          answer: 'У словнику мають бути ключі brand, model, price.'
        }
      ];
    }

    return [
      {
        id: 'group-1',
        layer: 'A',
        type: 'predict_output',
        title: 'Передбач значення',
        prompt: 'Що виведе цей код?',
        code: 'const user = { name: \"Діма\", age: 15, city: \"Київ\" };\\nconsole.log(user.city);',
        answer: 'Київ'
      },
      {
        id: 'group-2',
        layer: 'A',
        type: 'fix_bug',
        title: 'Знайди помилку',
        prompt: "Знайди пропущений символ в об'єкті.",
        code: 'const cat = {\\n  name: \"Мурка\"\\n  age: 4\\n};',
        answer: 'Потрібна кома після \"Мурка\".'
      },
      {
        id: 'group-3',
        layer: 'B',
        type: 'code_write',
        title: "Створи об'єкт",
        prompt: "Створи об'єкт phone з полями brand, model, price і виведи model.",
        code: 'const phone = {\\n  \\n};\\nconsole.log(phone.model);',
        answer: 'В обʼєкті мають бути поля brand, model, price.'
      }
    ];
  }

  private buildIndividualTask(student: any, isPython: boolean, index: number) {
    return {
      id: `individual-${index}-${student.id}`,
      studentId: student.id,
      studentName: student.name,
      avatarInitials: student.avatarInitials,
      concept: student.concept,
      reason: student.reason,
      layer: 'repair',
      type: 'repair_practice',
      title: `Індивідуальне: ${student.name}`,
      prompt: isPython
        ? 'Повтори маленький крок: створи словник pet з двома ключами і виведи один ключ.'
        : "Повтори маленький крок: створи об'єкт pet з двома полями і виведи одне поле.",
      code: isPython
        ? 'pet = {\\n  \\n}\\nprint(pet[\"name\"])'
        : 'const pet = {\\n  \\n};\\nconsole.log(pet.name);',
      answer: isPython ? 'Словник має ключ name.' : "Об'єкт має поле name."
    };
  }
}
