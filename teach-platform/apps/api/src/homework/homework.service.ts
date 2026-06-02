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
      orderBy: { createdAt: 'desc' },
    });
  }
}
