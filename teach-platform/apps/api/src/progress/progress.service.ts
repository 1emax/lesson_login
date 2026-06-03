import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ProgressService {
  constructor(private prisma: PrismaService) {}

  async getStudentProgress(studentId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: studentId },
      include: {
        groupMemberships: {
          include: { group: true }
        }
      }
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    let courseId = 'c_python';
    const hasWeb = user.groupMemberships.some(m => m.groupId === 'g_web_b');
    if (hasWeb) courseId = 'c_web';

    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: { themes: { include: { parts: true } } }
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const allPartIds = course.themes.flatMap(t => t.parts.map(p => p.id));
    const totalParts = allPartIds.length;

    const completedParts = await this.prisma.partProgress.count({
      where: { userId: studentId, status: 'COMPLETED', partId: { in: allPartIds } }
    });

    const inProgressPart = await this.prisma.partProgress.findFirst({
      where: { userId: studentId, status: 'IN_PROGRESS', partId: { in: allPartIds } }
    });

    const currentPartId = inProgressPart?.partId || allPartIds[0] || 'p_objects_create';

    const failedSubmissions = await this.prisma.submission.findMany({
      where: { userId: studentId, isCorrect: false },
      include: { step: true },
      take: 10
    });

    const concepts = new Set<string>();
    failedSubmissions.forEach(sub => {
      if (sub.step.exerciseJson) {
        try {
          const config = JSON.parse(sub.step.exerciseJson);
          if (config.concept) concepts.add(config.concept);
        } catch {}
      }
    });

    if (concepts.size === 0) {
      concepts.add("об'єкти");
      concepts.add("коми");
    }

    return {
      studentId,
      courseId,
      completedParts,
      totalParts,
      weakConcepts: Array.from(concepts),
      currentPartId
    };
  }


  async getPendingRequests() {
    return this.prisma.unlockRequest.findMany({
      where: { status: 'PENDING' },
      include: {
        user: true,
        part: true,
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async createUnlockRequest(userId: string, partId: string, message?: string) {
    const part = await this.prisma.coursePart.findUnique({
      where: { id: partId },
      include: { theme: { select: { courseId: true } } }
    });

    if (!part) {
      throw new NotFoundException('Part not found');
    }

    const membership = await this.prisma.groupMember.findFirst({
      where: {
        userId,
        group: { courseId: part.theme.courseId }
      },
      select: { id: true }
    });

    if (!membership) {
      throw new BadRequestException('Student is not assigned to this course');
    }

    const existing = await this.prisma.unlockRequest.findFirst({
      where: { userId, partId, status: 'PENDING' }
    });

    if (existing) {
      return existing;
    }

    const request = await this.prisma.unlockRequest.create({
      data: { userId, partId, status: 'PENDING' }
    });

    await this.prisma.partProgress.upsert({
      where: { userId_partId: { userId, partId } },
      update: { status: 'PENDING_UNLOCK' },
      create: { userId, partId, status: 'PENDING_UNLOCK' }
    });

    return { ...request, message };
  }

  async approveRequest(requestId: string) {
    const request = await this.prisma.unlockRequest.findUnique({
      where: { id: requestId }
    });

    if (!request) {
      throw new NotFoundException('Unlock request not found');
    }

    // Update request status
    const updatedRequest = await this.prisma.unlockRequest.update({
      where: { id: requestId },
      data: { status: 'APPROVED' }
    });

    // Update the student's actual PartProgress to UNLOCKED (or NOT_STARTED)
    // Upsert to ensure it exists
    await this.prisma.partProgress.upsert({
      where: {
        userId_partId: {
          userId: request.userId,
          partId: request.partId
        }
      },
      update: {
        status: 'NOT_STARTED'
      },
      create: {
        userId: request.userId,
        partId: request.partId,
        status: 'NOT_STARTED'
      }
    });

    return updatedRequest;
  }

  async rejectRequest(requestId: string) {
    const request = await this.prisma.unlockRequest.findUnique({
      where: { id: requestId }
    });

    if (!request) {
      throw new NotFoundException('Unlock request not found');
    }

    const updatedRequest = await this.prisma.unlockRequest.update({
      where: { id: requestId },
      data: { status: 'REJECTED' }
    });

    await this.prisma.partProgress.upsert({
      where: {
        userId_partId: {
          userId: request.userId,
          partId: request.partId
        }
      },
      update: { status: 'LOCKED' },
      create: { userId: request.userId, partId: request.partId, status: 'LOCKED' }
    });

    return updatedRequest;
  }
}
