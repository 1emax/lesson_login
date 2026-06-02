import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class LessonsService {
  constructor(private prisma: PrismaService) {}

  async getLiveLesson(groupId: string) {
    const session = await this.prisma.lessonSession.findFirst({
      where: { groupId, active: true },
      include: {
        group: {
          include: {
            course: {
              select: { id: true, title: true, icon: true }
            }
          }
        },
        presences: {
          orderBy: { joinedAt: "asc" },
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

    const session = await this.prisma.lessonSession.create({
      data: { groupId, active: true }
    });

    const members = await this.prisma.groupMember.findMany({
      where: { groupId },
      select: { userId: true }
    });

    if (members.length > 0) {
      await this.prisma.lessonPresence.createMany({
        data: members.map(member => ({
          sessionId: session.id,
          userId: member.userId,
          state: "idle"
        })),
        skipDuplicates: true
      });
    }

    return this.getLiveLesson(groupId);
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

  async recordStudentStatus(payload: {
    groupId: string;
    studentId: string;
    state: string;
    partId?: string;
    stepIndex?: number;
    helpMessage?: string;
    attempts?: number;
  }) {
    let session = await this.prisma.lessonSession.findFirst({
      where: { groupId: payload.groupId, active: true },
      select: { id: true }
    });

    if (!session) {
      session = await this.prisma.lessonSession.create({
        data: { groupId: payload.groupId, active: true },
        select: { id: true }
      });
    }

    return this.updatePresence({
      sessionId: session.id,
      userId: payload.studentId,
      state: payload.state,
      codeSnapshot: JSON.stringify({
        partId: payload.partId,
        stepIndex: payload.stepIndex,
        helpMessage: payload.helpMessage,
        attempts: payload.attempts
      })
    });
  }
}
