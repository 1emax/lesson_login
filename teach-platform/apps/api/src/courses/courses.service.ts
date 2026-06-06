import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { SandboxLanguage, SandboxService } from "../sandbox/sandbox.service";
import { ProgressStatus, Role, StepType } from "@prisma/client";

interface SubmitStepInput {
  userId: string;
  userRole?: Role | string;
  partId: string;
  stepId: string;
  code?: string;
  language?: SandboxLanguage;
  selectedAnswer?: string;
  clientMarkedCorrect?: boolean;
  clientResult?: string;
}

interface ExerciseAssertion {
  type: 'includes' | 'output_includes';
  value: string;
  message?: string;
}

interface UpdateCourseInput {
  title?: string;
  icon?: string;
  description?: string;
}

interface UpdatePartInput {
  title?: string;
  stepsCount?: number;
}

interface CreateStepInput {
  type?: StepType;
  contentJson?: string;
  exerciseJson?: string | null;
  published?: boolean;
}

interface UpdateStepInput {
  type?: StepType;
  contentJson?: string;
  exerciseJson?: string | null;
  published?: boolean;
}

interface AuthenticatedUser {
  id: string;
  role?: Role | string;
}

interface CourseOverviewStudent {
  id: string;
  name: string;
  avatarInitials: string;
  groupId: string;
  groupName: string;
  lastActivityAt: Date | null;
}

interface CourseOverviewGroup {
  id: string;
  name: string;
  membersCount: number;
  lastActivityAt: Date | null;
  averageProgress: number;
  helpNeededCount: number;
}

@Injectable()
export class CoursesService {
  constructor(
    private prisma: PrismaService,
    private sandboxService: SandboxService
  ) {}

  async listCourses(user: AuthenticatedUser) {
    if (this.isTeacher(user)) {
      return this.prisma.course.findMany();
    }

    return this.prisma.course.findMany({
      where: {
        groups: {
          some: {
            members: {
              some: { userId: user.id }
            }
          }
        }
      }
    });
  }

  async getCourse(courseId: string, user: AuthenticatedUser) {
    if (!this.isTeacher(user)) {
      await this.assertStudentCanAccessCourse(user.id, courseId);
      return this.getPublishedCourseForStudent(courseId);
    }

    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        themes: {
          include: {
            parts: {
              orderBy: { order: 'asc' }
            }
          },
          orderBy: { order: 'asc' }
        }
      }
    });

    if (!course) {
      throw new NotFoundException(`Course ${courseId} was not found`);
    }
    return course;
  }

  async getTeacherCourseOverview(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        themes: {
          orderBy: { order: 'asc' },
          include: {
            parts: {
              orderBy: { order: 'asc' },
              include: {
                steps: {
                  select: { id: true, published: true }
                }
              }
            }
          }
        },
        groups: {
          include: {
            members: {
              select: {
                userId: true,
                user: {
                  select: {
                    id: true,
                    name: true,
                    avatarInitials: true
                  }
                }
              }
            },
            sessions: { orderBy: { startedAt: 'desc' }, take: 1 }
          }
        }
      }
    });

    if (!course) {
      throw new NotFoundException(`Course ${courseId} was not found`);
    }

    const parts = course.themes.flatMap(theme => theme.parts);
    const partIds = parts.map(part => part.id);
    const steps = parts.flatMap(part => part.steps);
    const stepIds = steps.map(step => step.id);
    const allStudents = course.groups.flatMap(group =>
      group.members.map(member => ({
        id: member.user.id,
        name: member.user.name,
        avatarInitials: member.user.avatarInitials || member.user.name.slice(0, 2).toUpperCase(),
        groupId: group.id,
        groupName: group.name,
        lastActivityAt: null
      }))
    );

    const students: CourseOverviewStudent[] = await Promise.all(
      allStudents.map(async student => ({
        ...student,
        lastActivityAt: await this.latestStudentCourseActivity(student.id, partIds, stepIds)
      }))
    );

    const groups: CourseOverviewGroup[] = await Promise.all(
      course.groups.map(async group => {
        const memberIds = group.members.map(member => member.userId);
        const groupStudents = students.filter(student => student.groupId === group.id);
        const [helpNeededCount, averageProgress] = await Promise.all([
          this.prisma.helpRequest.count({
            where: {
              userId: { in: memberIds },
              partId: { in: partIds },
              status: 'OPEN'
            }
          }),
          this.averageProgressForUsers(memberIds, partIds)
        ]);
        const lastActivityAt = this.latestDate([
          ...groupStudents.map(student => student.lastActivityAt),
          group.sessions[0]?.startedAt || null
        ]);

        return {
          id: group.id,
          name: group.name,
          membersCount: group.members.length,
          lastActivityAt,
          averageProgress,
          helpNeededCount
        };
      })
    );

    const orderedGroups = groups.sort((a, b) => {
      const aTime = a.lastActivityAt ? a.lastActivityAt.getTime() : 0;
      const bTime = b.lastActivityAt ? b.lastActivityAt.getTime() : 0;
      return bTime - aTime || a.name.localeCompare(b.name, 'uk');
    });

    const orderedStudents = orderedGroups.flatMap(group =>
      students
        .filter(student => student.groupId === group.id)
        .sort((a, b) => {
          const aTime = a.lastActivityAt ? a.lastActivityAt.getTime() : 0;
          const bTime = b.lastActivityAt ? b.lastActivityAt.getTime() : 0;
          return bTime - aTime || a.name.localeCompare(b.name, 'uk');
        })
    );

    const heatmapRows = await Promise.all(
      course.themes.map(async theme => ({
        id: theme.id,
        label: theme.title,
        cells: await Promise.all(
          orderedStudents.map(async student => ({
            userId: student.id,
            status: await this.themeStatusForUser(student.id, theme.parts.map(part => part.id))
          }))
        )
      }))
    );

    const publishedStepsCount = steps.filter(step => step.published).length;
    const draftStepsCount = steps.filter(step => !step.published).length;
    const recentActiveGroup = orderedGroups.find(group => group.lastActivityAt);

    return {
      course: {
        id: course.id,
        title: course.title,
        icon: course.icon || '📚',
        description: course.description || ''
      },
      summary: {
        groupsCount: orderedGroups.length,
        studentsCount: orderedStudents.length,
        averageProgress: await this.averageProgressForUsers(orderedStudents.map(student => student.id), partIds),
        draftStepsCount,
        publishedStepsCount,
        weakConcepts: heatmapRows
          .filter(row => row.cells.some(cell => cell.status !== ProgressStatus.COMPLETED))
          .slice(0, 3)
          .map(row => row.label),
        recentActiveGroup: recentActiveGroup
          ? {
              id: recentActiveGroup.id,
              name: recentActiveGroup.name,
              lastActivityAt: recentActiveGroup.lastActivityAt
            }
          : null
      },
      groups: orderedGroups,
      heatmap: {
        headers: orderedStudents.map(student => ({
          id: student.id,
          name: student.name.split(' ')[0],
          groupId: student.groupId,
          groupName: student.groupName,
          lastActivityAt: student.lastActivityAt
        })),
        rows: heatmapRows
      }
    };
  }

  async getProgress(userId: string, courseId: string) {
    const courseParts = await this.prisma.coursePart.findMany({
      where: { theme: { courseId } },
      orderBy: [
        { theme: { order: 'asc' } },
        { order: 'asc' }
      ],
      select: { id: true }
    });

    const progress = await this.prisma.partProgress.findMany({
      where: {
        userId,
        part: { theme: { courseId } }
      }
    });

    const progressMap: Record<string, string> = {};
    courseParts.forEach((part, index) => {
      progressMap[part.id] = index === 0
        ? ProgressStatus.NOT_STARTED.toLowerCase()
        : ProgressStatus.LOCKED.toLowerCase();
    });

    progress.forEach(p => {
      progressMap[p.partId] = p.status.toLowerCase();
    });
    return progressMap;
  }

  async updateProgress(userId: string, partId: string, status: ProgressStatus) {
    if (!Object.values(ProgressStatus).includes(status)) {
      throw new BadRequestException(`Unsupported progress status: ${status}`);
    }

    await this.assertStudentCanOpenPart(userId, partId);

    const existing = await this.prisma.partProgress.findUnique({
      where: {
        userId_partId: { userId, partId }
      }
    });

    if (existing?.status === ProgressStatus.COMPLETED && status === ProgressStatus.IN_PROGRESS) {
      return existing;
    }

    return this.prisma.partProgress.upsert({
      where: {
        userId_partId: { userId, partId }
      },
      update: { status },
      create: { userId, partId, status }
    });
  }

  async submitStep(input: SubmitStepInput) {
    const step = await this.prisma.step.findUnique({
      where: { id: input.stepId },
      include: { part: { include: { theme: true } } }
    });

    if (!step) {
      throw new NotFoundException(`Step ${input.stepId} not found`);
    }

    if (step.partId !== input.partId) {
      throw new BadRequestException(`Step ${input.stepId} does not belong to part ${input.partId}`);
    }

    const isTeacher = this.isTeacher({ id: input.userId, role: input.userRole });

    if (!isTeacher && !step.published) {
      throw new NotFoundException(`Step ${input.stepId} not found`);
    }

    if (!isTeacher) {
      await this.assertStudentCanOpenPart(input.userId, input.partId);
    }

    const check = await this.checkStep(input, step);

    await this.prisma.submission.create({
      data: {
        userId: input.userId,
        stepId: input.stepId,
        code: input.code || input.selectedAnswer || '',
        result: check.result,
        isCorrect: check.isCorrect
      }
    });

    if (check.isCorrect) {
      await this.prisma.stepProgress.upsert({
        where: { userId_stepId: { userId: input.userId, stepId: input.stepId } },
        update: { completed: true },
        create: { userId: input.userId, stepId: input.stepId, completed: true }
      });

      await this.completePartIfReady(input.userId, step.part);
    }

    return {
      success: true,
      isCorrect: check.isCorrect,
      result: check.result,
      feedback: check.feedback
    };
  }

  private async checkStep(input: SubmitStepInput, step: any) {
    const content = this.parseJson(step.contentJson);
    const exercise = this.parseJson(step.exerciseJson || '{}');

    if (step.type === 'CHECKPOINT') {
      const isCorrect = Boolean(input.selectedAnswer) && input.selectedAnswer === content.answer;
      return {
        isCorrect,
        result: input.selectedAnswer || '',
        feedback: isCorrect
          ? '✅ Правильно.'
          : '❌ Спробуй ще раз і перечитай приклад.'
      };
    }

    if (!step.exerciseJson) {
      return {
        isCorrect: input.clientMarkedCorrect ?? true,
        result: input.clientResult || '',
        feedback: 'Крок зараховано.'
      };
    }

    const runResult = await this.sandboxService.runCode(input.code || '', input.language);
    const combinedOutput = [runResult.stdout, runResult.stderr].filter(Boolean).join('\n');

    if (!runResult.success) {
      return {
        isCorrect: false,
        result: combinedOutput,
        feedback: this.explainCommonError(combinedOutput)
      };
    }

    const assertions = Array.isArray(exercise.assertions) ? exercise.assertions as ExerciseAssertion[] : [];
    for (const assertion of assertions) {
      if (assertion.type === 'includes' && !(input.code || '').includes(assertion.value)) {
        return {
          isCorrect: false,
          result: combinedOutput,
          feedback: assertion.message || `Код має містити: ${assertion.value}`
        };
      }

      if (assertion.type === 'output_includes' && !combinedOutput.includes(assertion.value)) {
        return {
          isCorrect: false,
          result: combinedOutput,
          feedback: assertion.message || `Вивід має містити: ${assertion.value}`
        };
      }
    }

    if (exercise.expectedOutput && !combinedOutput.includes(exercise.expectedOutput)) {
      return {
        isCorrect: false,
        result: combinedOutput,
        feedback: `Очікуваний вивід має містити: ${exercise.expectedOutput}`
      };
    }

    return {
      isCorrect: true,
      result: combinedOutput,
      feedback: '✅ Відмінно. Завдання виконано.'
    };
  }

  private async completePartIfReady(userId: string, part: any) {
    const partSteps = await this.prisma.step.findMany({
      where: { partId: part.id, published: true }
    });

    const completedCount = await this.prisma.stepProgress.count({
      where: {
        userId,
        stepId: { in: partSteps.map(s => s.id) },
        completed: true
      }
    });

    if (completedCount !== partSteps.length || partSteps.length === 0) {
      await this.prisma.partProgress.upsert({
        where: { userId_partId: { userId, partId: part.id } },
        update: { status: 'IN_PROGRESS' },
        create: { userId, partId: part.id, status: 'IN_PROGRESS' }
      });
      return;
    }

    await this.prisma.partProgress.upsert({
      where: { userId_partId: { userId, partId: part.id } },
      update: { status: 'COMPLETED' },
      create: { userId, partId: part.id, status: 'COMPLETED' }
    });

    const nextPart = await this.findNextPart(part);
    if (nextPart) {
      await this.unlockNextPart(userId, nextPart.id);
    }
  }

  private async unlockNextPart(userId: string, partId: string) {
    const existing = await this.prisma.partProgress.findUnique({
      where: { userId_partId: { userId, partId } }
    });

    if (existing?.status === ProgressStatus.COMPLETED || existing?.status === ProgressStatus.IN_PROGRESS) {
      return existing;
    }

    return this.prisma.partProgress.upsert({
      where: { userId_partId: { userId, partId } },
      update: { status: ProgressStatus.NOT_STARTED },
      create: { userId, partId, status: ProgressStatus.NOT_STARTED }
    });
  }

  private async findNextPart(part: any) {
    const sameThemeNext = await this.prisma.coursePart.findFirst({
      where: { themeId: part.themeId, order: { gt: part.order } },
      orderBy: { order: 'asc' }
    });
    if (sameThemeNext) return sameThemeNext;

    const currentTheme = await this.prisma.theme.findUnique({ where: { id: part.themeId } });
    if (!currentTheme) return null;

    const nextTheme = await this.prisma.theme.findFirst({
      where: { courseId: currentTheme.courseId, order: { gt: currentTheme.order } },
      orderBy: { order: 'asc' },
      include: { parts: { orderBy: { order: 'asc' }, take: 1 } }
    });

    return nextTheme?.parts[0] || null;
  }

  private async assertStudentCanAccessCourse(userId: string, courseId: string) {
    const membership = await this.prisma.groupMember.findFirst({
      where: {
        userId,
        group: { courseId }
      },
      select: { id: true }
    });

    if (!membership) {
      throw new ForbiddenException("Student is not assigned to this course");
    }
  }

  private async assertStudentCanAccessPart(userId: string, partId: string) {
    const part = await this.prisma.coursePart.findUnique({
      where: { id: partId },
      include: {
        theme: {
          select: { courseId: true }
        }
      }
    });

    if (!part) {
      throw new NotFoundException(`Part ${partId} was not found`);
    }

    const membership = await this.prisma.groupMember.findFirst({
      where: {
        userId,
        group: { courseId: part.theme.courseId }
      },
      select: { id: true }
    });

    if (!membership) {
      throw new ForbiddenException("Student is not assigned to this course");
    }

    return part;
  }

  private async assertStudentCanOpenPart(userId: string, partId: string) {
    const part = await this.assertStudentCanAccessPart(userId, partId);
    const progress = await this.prisma.partProgress.findUnique({
      where: {
        userId_partId: { userId, partId }
      },
      select: { status: true }
    });

    if (progress?.status === ProgressStatus.LOCKED || progress?.status === ProgressStatus.PENDING_UNLOCK) {
      throw new ForbiddenException("Part is locked for this student");
    }

    if (!progress && !(await this.isFirstPublishedPart(part.theme.courseId, partId))) {
      throw new ForbiddenException("Part is locked for this student");
    }
  }

  private parseJson(value: string | null | undefined) {
    if (!value) return {};
    try {
      return JSON.parse(value);
    } catch {
      return {};
    }
  }

  private explainCommonError(error: string) {
    if (error.includes('Unexpected identifier') || error.includes('Unexpected token')) {
      return "Схоже на синтаксичну помилку. Для об'єкта перевір коми між полями та закриваючу дужку.";
    }
    if (error.includes('is not defined')) {
      return 'Назва використовується до створення або написана не так само, як у визначенні.';
    }
    if (error.includes('timed out')) {
      return 'Код виконувався занадто довго. Перевір, чи немає нескінченного циклу.';
    }
    return 'Код запустився з помилкою. Подивись на перший рядок помилки та місце, яке він показує.';
  }


  async getPart(partId: string, user: AuthenticatedUser) {
    const isTeacher = this.isTeacher(user);
    const part = await this.prisma.coursePart.findUnique({
      where: { id: partId },
      include: {
        theme: {
          select: {
            courseId: true,
            course: {
              select: { id: true, title: true, icon: true }
            }
          }
        },
        steps: {
          where: isTeacher ? undefined : { published: true },
          orderBy: { order: 'asc' }
        }
      }
    });
    if (!part) throw new NotFoundException(`Part ${partId} not found`);

    if (!isTeacher) {
      await this.assertStudentCanOpenPart(user.id, partId);
      if (part.steps.length === 0) {
        throw new NotFoundException(`Part ${partId} not found`);
      }
    }

    return part;
  }

  async createCourse(payload: { title: string; icon?: string; description?: string }) {
    const { title, icon, description } = payload;
    if (!title?.trim()) {
      throw new BadRequestException('Course title is required');
    }

    const id = 'c_' + title.toLowerCase().replace(/[^a-z0-9]/g, '_');
    return this.prisma.course.create({
      data: {
        id,
        title,
        icon: icon || '📚',
        description: description || ''
      }
    });
  }

  async createTheme(courseId: string, payload: { title: string }) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new NotFoundException(`Course ${courseId} was not found`);

    const title = payload.title?.trim();
    if (!title) throw new BadRequestException('Theme title is required');

    const lastTheme = await this.prisma.theme.findFirst({
      where: { courseId },
      orderBy: { order: 'desc' }
    });

    return this.prisma.theme.create({
      data: {
        courseId,
        title,
        order: (lastTheme?.order ?? 0) + 1
      }
    });
  }

  async createPart(themeId: string, payload: { title: string }) {
    const theme = await this.prisma.theme.findUnique({ where: { id: themeId } });
    if (!theme) throw new NotFoundException(`Theme ${themeId} was not found`);

    const title = payload.title?.trim();
    if (!title) throw new BadRequestException('Part title is required');

    const lastPart = await this.prisma.coursePart.findFirst({
      where: { themeId },
      orderBy: { order: 'desc' }
    });

    return this.prisma.coursePart.create({
      data: {
        themeId,
        title,
        order: (lastPart?.order ?? 0) + 1,
        stepsCount: 0
      }
    });
  }

  async createStep(partId: string, payload: CreateStepInput) {
    const part = await this.prisma.coursePart.findUnique({ where: { id: partId } });
    if (!part) throw new NotFoundException(`Part ${partId} was not found`);

    const contentJson = payload.contentJson ?? JSON.stringify({ text: 'Новий крок' });
    const exerciseJson = payload.exerciseJson ?? null;

    this.assertJson(contentJson, 'contentJson');
    if (exerciseJson) {
      this.assertJson(exerciseJson, 'exerciseJson');
    }

    const lastStep = await this.prisma.step.findFirst({
      where: { partId },
      orderBy: { order: 'desc' }
    });

    return this.prisma.$transaction(async tx => {
      const step = await tx.step.create({
        data: {
          partId,
          order: (lastStep?.order ?? 0) + 1,
          type: payload.type || StepType.EXPLANATION,
          contentJson,
          exerciseJson,
          published: payload.published ?? false
        }
      });

      const stepsCount = await tx.step.count({ where: { partId } });
      await tx.coursePart.update({
        where: { id: partId },
        data: { stepsCount }
      });

      return step;
    });
  }

  async updateCourse(courseId: string, payload: UpdateCourseInput) {
    const existing = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!existing) throw new NotFoundException(`Course ${courseId} was not found`);

    return this.prisma.course.update({
      where: { id: courseId },
      data: {
        title: payload.title?.trim() || undefined,
        icon: payload.icon?.trim() || undefined,
        description: payload.description ?? undefined
      }
    });
  }

  async updatePart(partId: string, payload: UpdatePartInput) {
    const existing = await this.prisma.coursePart.findUnique({ where: { id: partId } });
    if (!existing) throw new NotFoundException(`Part ${partId} was not found`);

    return this.prisma.coursePart.update({
      where: { id: partId },
      data: {
        title: payload.title?.trim() || undefined,
        stepsCount: typeof payload.stepsCount === 'number' ? payload.stepsCount : undefined
      }
    });
  }

  async updateStep(stepId: string, payload: UpdateStepInput) {
    const existing = await this.prisma.step.findUnique({ where: { id: stepId } });
    if (!existing) throw new NotFoundException(`Step ${stepId} was not found`);

    if (payload.contentJson !== undefined) {
      this.assertJson(payload.contentJson, 'contentJson');
    }

    if (payload.exerciseJson) {
      this.assertJson(payload.exerciseJson, 'exerciseJson');
    }

    return this.prisma.step.update({
      where: { id: stepId },
      data: {
        type: payload.type,
        contentJson: payload.contentJson,
        exerciseJson: payload.exerciseJson,
        published: payload.published
      }
    });
  }

  private assertJson(value: string, fieldName: string) {
    try {
      JSON.parse(value);
    } catch {
      throw new BadRequestException(`${fieldName} must be valid JSON`);
    }
  }

  private latestDate(values: Array<Date | null | undefined>) {
    const timestamps = values
      .filter((value): value is Date => Boolean(value))
      .map(value => value.getTime());
    if (timestamps.length === 0) return null;
    return new Date(Math.max(...timestamps));
  }

  private async latestStudentCourseActivity(userId: string, partIds: string[], stepIds: string[]) {
    const [submission, progress, help] = await Promise.all([
      this.prisma.submission.findFirst({
        where: { userId, stepId: { in: stepIds } },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true }
      }),
      this.prisma.partProgress.findFirst({
        where: { userId, partId: { in: partIds } },
        orderBy: { updatedAt: 'desc' },
        select: { updatedAt: true }
      }),
      this.prisma.helpRequest.findFirst({
        where: { userId, partId: { in: partIds } },
        orderBy: { updatedAt: 'desc' },
        select: { updatedAt: true }
      })
    ]);

    return this.latestDate([submission?.createdAt, progress?.updatedAt, help?.updatedAt]);
  }

  private async averageProgressForUsers(userIds: string[], partIds: string[]) {
    if (userIds.length === 0 || partIds.length === 0) return 0;

    const progresses = await this.prisma.partProgress.findMany({
      where: { userId: { in: userIds }, partId: { in: partIds } },
      select: { userId: true, status: true }
    });

    const userAverages = userIds.map(userId => {
      const completed = progresses.filter(progress =>
        progress.userId === userId && progress.status === ProgressStatus.COMPLETED
      ).length;
      return Math.round((completed / partIds.length) * 100);
    });

    return Math.round(userAverages.reduce((sum, value) => sum + value, 0) / userAverages.length);
  }

  private async themeStatusForUser(userId: string, partIds: string[]) {
    if (partIds.length === 0) return ProgressStatus.NOT_STARTED;

    const progresses = await this.prisma.partProgress.findMany({
      where: { userId, partId: { in: partIds } },
      select: { partId: true, status: true }
    });

    if (progresses.length === 0) return ProgressStatus.NOT_STARTED;
    const completedPartIds = new Set(
      progresses
        .filter(progress => progress.status === ProgressStatus.COMPLETED)
        .map(progress => progress.partId)
    );
    if (partIds.every(partId => completedPartIds.has(partId))) {
      return ProgressStatus.COMPLETED;
    }
    if (completedPartIds.size > 0 || progresses.some(progress => progress.status === ProgressStatus.IN_PROGRESS)) {
      return ProgressStatus.IN_PROGRESS;
    }
    if (progresses.some(progress => progress.status === ProgressStatus.PENDING_UNLOCK)) {
      return ProgressStatus.PENDING_UNLOCK;
    }
    if (progresses.some(progress => progress.status === ProgressStatus.NOT_STARTED)) {
      return ProgressStatus.NOT_STARTED;
    }
    return ProgressStatus.LOCKED;
  }

  private async getPublishedCourseForStudent(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        themes: {
          include: {
            parts: {
              include: {
                steps: {
                  where: { published: true },
                  select: { id: true }
                }
              },
              orderBy: { order: 'asc' }
            }
          },
          orderBy: { order: 'asc' }
        }
      }
    });

    if (!course) {
      throw new NotFoundException(`Course ${courseId} was not found`);
    }

    return {
      ...course,
      themes: course.themes
        .map(theme => ({
          ...theme,
          parts: theme.parts
            .map(part => {
              const { steps, ...publicPart } = part;
              return {
                ...publicPart,
                stepsCount: steps.length
              };
            })
            .filter(part => part.stepsCount > 0)
        }))
        .filter(theme => theme.parts.length > 0)
    };
  }

  private async isFirstPublishedPart(courseId: string, partId: string) {
    const firstPart = await this.prisma.coursePart.findFirst({
      where: {
        theme: { courseId },
        steps: { some: { published: true } }
      },
      orderBy: [
        { theme: { order: 'asc' } },
        { order: 'asc' }
      ],
      select: { id: true }
    });

    return firstPart?.id === partId;
  }

  private isTeacher(user: AuthenticatedUser) {
    return user.role?.toString().toUpperCase() === Role.TEACHER;
  }
}
