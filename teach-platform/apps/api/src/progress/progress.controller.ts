import { Body, Controller, ForbiddenException, Get, Param, Post, Request, UseGuards } from "@nestjs/common";
import { ProgressService } from "./progress.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("progress")
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @UseGuards(JwtAuthGuard)
  @Get("pending")
  getPendingRequests(@Request() req: any) {
    if (req.user.role !== "TEACHER") {
      throw new ForbiddenException("Only teachers can list pending unlock requests");
    }

    return this.progressService.getPendingRequests();
  }

  @UseGuards(JwtAuthGuard)
  @Post("request")
  createUnlockRequest(
    @Body("partId") partId: string,
    @Body("message") message: string | undefined,
    @Request() req: any
  ) {
    return this.progressService.createUnlockRequest(req.user.id, partId, message);
  }

  @UseGuards(JwtAuthGuard)
  @Post("approve/:requestId")
  approveRequest(@Param("requestId") requestId: string, @Request() req: any) {
    if (req.user.role !== "TEACHER") {
      throw new ForbiddenException("Only teachers can approve unlock requests");
    }

    return this.progressService.approveRequest(requestId);
  }

  @UseGuards(JwtAuthGuard)
  @Post("reject/:requestId")
  rejectRequest(@Param("requestId") requestId: string, @Request() req: any) {
    if (req.user.role !== "TEACHER") {
      throw new ForbiddenException("Only teachers can reject unlock requests");
    }

    return this.progressService.rejectRequest(requestId);
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  getMyProgress(@Request() req: any) {
    return this.progressService.getStudentProgress(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Get(":studentId")
  getStudentProgress(@Param("studentId") studentId: string, @Request() req: any) {
    if (req.user.role !== "TEACHER" && req.user.id !== studentId) {
      throw new ForbiddenException("Students can only read their own progress");
    }

    return this.progressService.getStudentProgress(studentId);
  }
}
