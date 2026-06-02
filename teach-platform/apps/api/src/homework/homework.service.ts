import { Injectable } from "@nestjs/common";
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

    return this.prisma.homework.findMany({
      where: { courseId: { in: Array.from(new Set(courseIds)) } },
      include: {
        submissions: {
          where: { userId }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async submitHomework(homeworkId: string, userId: string, answersJson: string, score?: number) {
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
}
