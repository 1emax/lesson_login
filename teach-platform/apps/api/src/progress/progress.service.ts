import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ProgressService {
  constructor(private prisma: PrismaService) {}

  getStudentProgress(studentId: string) {
    // Stub
    return {
      studentId,
      courseId: "python",
      completedParts: 18,
      totalParts: 25,
      weakConcepts: ["об'єкти", "виклик функції"],
      currentPartId: "objects-create"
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
}

