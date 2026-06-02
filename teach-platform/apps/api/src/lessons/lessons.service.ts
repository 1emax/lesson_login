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
    await this.prisma.lessonSession.updateMany({
      where: { groupId, active: true },
      data: { active: false, endedAt: new Date() }
    });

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

  async updatePresence(payload: {
    sessionId: string;
    userId: string;
    state: string;
    codeSnapshot?: string;
  }) {
    return this.prisma.lessonPresence.upsert({
      where: {
        sessionId_userId: {
          sessionId: payload.sessionId,
          userId: payload.userId
        }
      },
      update: {
        state: payload.state,
        codeSnapshot: payload.codeSnapshot,
        leftAt: null
      },
      create: {
        sessionId: payload.sessionId,
        userId: payload.userId,
        state: payload.state,
        codeSnapshot: payload.codeSnapshot
      },
      include: {
        user: {
          select: { id: true, name: true, avatarInitials: true }
        }
      }
    });
  }
}
