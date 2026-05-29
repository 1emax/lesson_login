import { Controller, Get, Param, Post, Body } from "@nestjs/common";
import { ProgressService } from "./progress.service";

@Controller("progress")
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get("pending")
  getPendingRequests() {
    return this.progressService.getPendingRequests();
  }

  @Post("approve/:requestId")
  approveRequest(@Param("requestId") requestId: string) {
    return this.progressService.approveRequest(requestId);
  }

  @Get(":studentId")
  getStudentProgress(@Param("studentId") studentId: string) {
    return this.progressService.getStudentProgress(studentId);
  }
}

