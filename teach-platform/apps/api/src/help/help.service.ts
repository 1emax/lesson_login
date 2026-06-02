import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class HelpService {
  constructor(private prisma: PrismaService) {}

  async listOpenRequests() {
    return this.prisma.helpRequest.findMany({
      where: { status: "OPEN" },
      include: { user: true }
    });
  }

  async answerRequest(helpRequestId: string, response: string) {
    const request = await this.prisma.helpRequest.findUnique({
      where: { id: helpRequestId },
      include: { user: true }
    });
    
    if (!request) {
      throw new NotFoundException(`Help request ${helpRequestId} was not found`);
    }

    return this.prisma.helpRequest.update({
      where: { id: helpRequestId },
      data: {
        status: "RESOLVED",
        reply: response
      },
      include: { user: true }
    });
  }

  async createRequest(userId: string, message: string, partId?: string, stepId?: string) {
    return this.prisma.helpRequest.create({
      data: {
        userId,
        message,
        partId,
        stepId,
        status: "OPEN"
      },
      include: { user: true }
    });
  }
}


