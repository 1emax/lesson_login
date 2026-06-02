import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class CoursesService {
  constructor(private prisma: PrismaService) {}

  async listCourses() {
    return this.prisma.course.findMany();
  }

  async getCourse(courseId: string) {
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

  async getProgress(userId: string, courseId: string) {
    const progress = await this.prisma.partProgress.findMany({
      where: {
        userId,
        part: { theme: { courseId } }
      }
    });
    // Transform to record map
    const progressMap: Record<string, string> = {};
    progress.forEach(p => {
      progressMap[p.partId] = p.status.toLowerCase();
    });
    return progressMap;
  }

  async updateProgress(userId: string, partId: string, status: any) {
    return this.prisma.partProgress.upsert({
      where: {
        userId_partId: { userId, partId }
      },
      update: { status },
      create: { userId, partId, status }
    });
  }

  async submitStep(userId: string, stepId: string, code: string, isCorrect: boolean, result: string) {
    // Save submission
    await this.prisma.submission.create({
      data: {
        userId,
        stepId,
        code,
        result,
        isCorrect
      }
    });

    if (isCorrect) {
      await this.prisma.stepProgress.upsert({
        where: { userId_stepId: { userId, stepId } },
        update: { completed: true },
        create: { userId, stepId, completed: true }
      });

      const step = await this.prisma.step.findUnique({
        where: { id: stepId },
        include: { part: true }
      });

      if (step) {
        const part = step.part;
        const partSteps = await this.prisma.step.findMany({
          where: { partId: part.id }
        });

        const completedCount = await this.prisma.stepProgress.count({
          where: {
            userId,
            stepId: { in: partSteps.map(s => s.id) },
            completed: true
          }
        });

        if (completedCount === partSteps.length && partSteps.length > 0) {
          await this.prisma.partProgress.upsert({
            where: { userId_partId: { userId, partId: part.id } },
            update: { status: 'COMPLETED' },
            create: { userId, partId: part.id, status: 'COMPLETED' }
          });

          const nextPart = await this.prisma.coursePart.findFirst({
            where: {
              themeId: part.themeId,
              order: part.order + 1
            }
          });

          if (nextPart) {
            await this.prisma.partProgress.upsert({
              where: { userId_partId: { userId, partId: nextPart.id } },
              update: { status: 'NOT_STARTED' },
              create: { userId, partId: nextPart.id, status: 'NOT_STARTED' }
            });
          } else {
            const currentTheme = await this.prisma.theme.findUnique({
              where: { id: part.themeId }
            });
            if (currentTheme) {
              const nextTheme = await this.prisma.theme.findFirst({
                where: {
                  courseId: currentTheme.courseId,
                  order: currentTheme.order + 1
                },
                include: { parts: { orderBy: { order: 'asc' }, take: 1 } }
              });

              if (nextTheme && nextTheme.parts[0]) {
                const firstPart = nextTheme.parts[0];
                await this.prisma.partProgress.upsert({
                  where: { userId_partId: { userId, partId: firstPart.id } },
                  update: { status: 'NOT_STARTED' },
                  create: { userId, partId: firstPart.id, status: 'NOT_STARTED' }
                });
              }
            }
          }
        }
      }
    }

    return { success: true };
  }


  async getPart(partId: string) {
    const part = await this.prisma.coursePart.findUnique({
      where: { id: partId },
      include: {
        steps: {
          orderBy: { order: 'asc' }
        }
      }
    });
    if (!part) throw new NotFoundException(`Part ${partId} not found`);
    return part;
  }

  async createCourse(payload: { title: string; icon?: string; description?: string }) {
    const { title, icon, description } = payload;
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
}

