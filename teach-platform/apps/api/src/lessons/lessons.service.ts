import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class LessonsService {
  constructor(private prisma: PrismaService) {}

  async getLiveLesson(groupId: string) {
    const session = await this.prisma.lessonSession.findFirst({
      where: { groupId, active: true },
      include: {
        presences: {
          include: {
            user: {
              select: { id: true, name: true, avatarInitials: true }
            }
          }
        }
      }
    });

    if (!session) {
      throw new NotFoundException('No active lesson session found for this group');
    }

    return session;
  }

  async startLesson(groupId: string) {
    return this.prisma.lessonSession.create({
      data: { groupId, active: true }
    });
  }

  async endLesson(sessionId: string) {
    return this.prisma.lessonSession.update({
      where: { id: sessionId },
      data: { active: false, endedAt: new Date() }
    });
  }
}

