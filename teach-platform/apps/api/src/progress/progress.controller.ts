import { Controller, Get, Param } from "@nestjs/common";
import { ProgressService } from "./progress.service";

@Controller("progress")
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get(":studentId")
  getStudentProgress(@Param("studentId") studentId: string) {
    return this.progressService.getStudentProgress(studentId);
  }
}

