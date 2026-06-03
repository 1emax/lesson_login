import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

interface LessonSnapshot {
  partId?: string;
  stepIndex?: number;
  helpMessage?: string;
  attempts?: number;
}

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

  async getStudentLiveContext(userId: string, partId: string) {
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
      include: {
        group: {
          include: {
            course: {
              select: { id: true, title: true, icon: true }
            },
            sessions: {
              where: { active: true },
              orderBy: { startedAt: "desc" },
              take: 1
            }
          }
        }
      }
    });

    if (!membership) {
      throw new NotFoundException(`Student is not assigned to a group for part ${partId}`);
    }

    const session = membership.group.sessions[0] || null;

    return {
      group: {
        id: membership.group.id,
        name: membership.group.name,
        courseId: membership.group.courseId,
        courseTitle: membership.group.course?.title || part.theme.course.title,
        courseIcon: membership.group.course?.icon || part.theme.course.icon || "📚"
      },
      session: session
        ? {
            id: session.id,
            startedAt: session.startedAt,
            active: session.active
          }
        : null
    };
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
    await this.prisma.lessonSession.update({
      where: { id: sessionId },
      data: { active: false, endedAt: new Date() }
    });

    return this.getLessonSummary(sessionId);
  }

  async getLessonSummary(sessionId: string) {
    const session = await this.prisma.lessonSession.findUnique({
      where: { id: sessionId },
      include: {
        group: {
          include: {
            course: {
              select: { id: true, title: true, icon: true }
            },
            members: {
              include: {
                user: {
                  select: { id: true, name: true, avatarInitials: true }
                }
              }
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
      throw new NotFoundException(`Lesson session ${sessionId} was not found`);
    }

    const memberIds = session.group?.members.map(member => member.userId) || [];
    const since = session.startedAt;
    const until = session.endedAt || new Date();

    let recentSubmissions = memberIds.length
      ? await this.prisma.submission.findMany({
          where: {
            userId: { in: memberIds },
            createdAt: { gte: since, lte: until }
          },
          include: {
            user: { select: { id: true, name: true, avatarInitials: true } },
            step: { include: { part: { include: { theme: true } } } }
          },
          orderBy: { createdAt: "desc" },
          take: 30
        })
      : [];

    if (memberIds.length > 0 && recentSubmissions.length === 0) {
      recentSubmissions = await this.prisma.submission.findMany({
        where: { userId: { in: memberIds } },
        include: {
          user: { select: { id: true, name: true, avatarInitials: true } },
          step: { include: { part: { include: { theme: true } } } }
        },
        orderBy: { createdAt: "desc" },
        take: 30
      });
    }

    let helpRequests = memberIds.length
      ? await this.prisma.helpRequest.findMany({
          where: {
            userId: { in: memberIds },
            createdAt: { gte: since, lte: until }
          },
          include: {
            user: { select: { id: true, name: true, avatarInitials: true } }
          },
          orderBy: { createdAt: "desc" },
          take: 20
        })
      : [];

    if (memberIds.length > 0 && helpRequests.length === 0) {
      helpRequests = await this.prisma.helpRequest.findMany({
        where: { userId: { in: memberIds } },
        include: {
          user: { select: { id: true, name: true, avatarInitials: true } }
        },
        orderBy: { createdAt: "desc" },
        take: 20
      });
    }

    const firstCourseTheme = session.group?.course?.id
      ? await this.prisma.theme.findFirst({
          where: { courseId: session.group.course.id },
          orderBy: { order: "asc" }
        })
      : null;

    const presenceRows = session.presences.map(presence => {
      const snapshot = this.parseSnapshot(presence.codeSnapshot);
      return {
        userId: presence.userId,
        name: presence.user.name,
        avatarInitials: presence.user.avatarInitials,
        state: presence.state,
        partId: snapshot.partId || null,
        stepIndex: Number(snapshot.stepIndex || 1),
        attempts: Number(snapshot.attempts || 0),
        helpMessage: snapshot.helpMessage || null,
        joinedAt: presence.joinedAt,
        leftAt: presence.leftAt
      };
    });

    const stateCounts = presenceRows.reduce(
      (counts, presence) => {
        if (presence.state === "help_requested") counts.help += 1;
        else if (presence.state === "stuck" || presence.state === "blocked") counts.stuck += 1;
        else if (presence.state === "idle") counts.idle += 1;
        else counts.active += 1;
        return counts;
      },
      { active: 0, stuck: 0, idle: 0, help: 0 }
    );

    const failedSubmissions = recentSubmissions.filter(submission => !submission.isCorrect);
    const successfulStudentIds = new Set(
      recentSubmissions.filter(submission => submission.isCorrect).map(submission => submission.userId)
    );
    const topic = recentSubmissions[0]?.step?.part?.theme?.title || firstCourseTheme?.title || "Поточна тема";
    const partTitle = recentSubmissions[0]?.step?.part?.title || "Практика";
    const durationMinutes = Math.max(1, Math.round((until.getTime() - since.getTime()) / 60000));

    return {
      id: session.id,
      active: session.active,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      durationMinutes,
      group: session.group
        ? {
            id: session.group.id,
            name: session.group.name,
            courseId: session.group.courseId,
            courseTitle: session.group.course?.title || "Курс",
            courseIcon: session.group.course?.icon || "📚"
          }
        : null,
      lesson: {
        topic,
        partTitle,
        studentsCount: session.group?.members.length || session.presences.length,
        activeCount: stateCounts.active + stateCounts.help + stateCounts.stuck,
        passRate: memberIds.length ? Math.round((successfulStudentIds.size / memberIds.length) * 100) : 0
      },
      stateCounts,
      presences: presenceRows,
      helpRequests: helpRequests.map(request => ({
        id: request.id,
        status: request.status,
        message: request.message,
        reply: request.reply,
        createdAt: request.createdAt,
        student: request.user
      })),
      errorPatterns: this.buildErrorPatterns([
        ...failedSubmissions.map(submission => submission.result || ""),
        ...helpRequests.map(request => request.message || ""),
        ...presenceRows.map(presence => presence.helpMessage || "")
      ]),
      strugglingStudents: this.buildStrugglingStudents(presenceRows, failedSubmissions, helpRequests),
      recommendations: this.buildRecommendations(stateCounts, failedSubmissions.length, helpRequests.length)
    };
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
    const membership = await this.prisma.groupMember.findUnique({
      where: {
        groupId_userId: {
          groupId: payload.groupId,
          userId: payload.studentId
        }
      },
      select: { id: true }
    });

    if (!membership) {
      throw new BadRequestException("Student is not a member of this lesson group");
    }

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

  private parseSnapshot(snapshot?: string | null): LessonSnapshot {
    if (!snapshot) return {};

    try {
      return JSON.parse(snapshot);
    } catch {
      return {};
    }
  }

  private buildErrorPatterns(messages: string[]) {
    const counts = new Map<string, number>();

    for (const raw of messages) {
      const message = raw.toLowerCase().trim();
      if (!message) continue;

      let label = "потрібна ручна перевірка";
      if (message.includes("comma") || message.includes("ком")) label = "пропущений розділювач";
      else if (message.includes("undefined") || message.includes("not defined")) label = "назва не визначена";
      else if (message.includes("syntax") || message.includes("invalid")) label = "синтаксична помилка";
      else if (message.includes("key") || message.includes("ключ")) label = "читання ключа/поля";
      else if (message.includes("function") || message.includes("функц")) label = "виклик функції";

      counts.set(label, (counts.get(label) || 0) + 1);
    }

    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }

  private buildStrugglingStudents(presences: any[], failedSubmissions: any[], helpRequests: any[]) {
    const byUser = new Map<string, any>();

    for (const presence of presences) {
      if (presence.state !== "stuck" && presence.state !== "blocked" && presence.state !== "help_requested") continue;

      byUser.set(presence.userId, {
        id: presence.userId,
        name: presence.name,
        avatarInitials: presence.avatarInitials,
        concept: presence.helpMessage || (presence.state === "help_requested" ? "потрібна допомога" : "застряг на кроці"),
        reason: `${presence.attempts || 0} спроб, крок ${presence.stepIndex || 1}`
      });
    }

    for (const request of helpRequests) {
      byUser.set(request.userId, {
        id: request.userId,
        name: request.user.name,
        avatarInitials: request.user.avatarInitials,
        concept: request.message || "запит допомоги",
        reason: request.status === "OPEN" ? "відкритий запит" : "запит закрито"
      });
    }

    for (const submission of failedSubmissions.filter(item => item.attempts >= 2)) {
      byUser.set(submission.userId, {
        id: submission.userId,
        name: submission.user.name,
        avatarInitials: submission.user.avatarInitials,
        concept: submission.step?.part?.title || "практика",
        reason: `${submission.attempts} спроб`
      });
    }

    return Array.from(byUser.values()).slice(0, 5);
  }

  private buildRecommendations(stateCounts: { active: number; stuck: number; idle: number; help: number }, failedCount: number, helpCount: number) {
    const recommendations: string[] = [];

    if (stateCounts.help > 0 || helpCount > 0) {
      recommendations.push("Перед домашнім завданням закрийте відкриті запити допомоги.");
    }

    if (stateCounts.stuck > 0 || failedCount >= 3) {
      recommendations.push("Додайте короткий repair-блок на типову помилку групи.");
    }

    if (stateCounts.idle > 0) {
      recommendations.push("Перевірте неактивних учнів окремо: можливо, вони не встигли включитися в практику.");
    }

    if (recommendations.length === 0) {
      recommendations.push("Можна переходити до домашнього завдання з одним груповим і одним індивідуальним шаром.");
    }

    return recommendations;
  }
}
