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
}

