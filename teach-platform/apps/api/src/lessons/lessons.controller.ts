import { Body, Controller, Get, Param, Post, Request, UseGuards } from "@nestjs/common";
import { LessonsService } from "./lessons.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("lessons")
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Get("live/:groupId")
  getLiveLesson(@Param("groupId") groupId: string) {
    return this.lessonsService.getLiveLesson(groupId);
  }

  @Post("start/:groupId")
  startLesson(@Param("groupId") groupId: string) {
    return this.lessonsService.startLesson(groupId);
  }

  @Post("end/:sessionId")
  endLesson(@Param("sessionId") sessionId: string) {
    return this.lessonsService.endLesson(sessionId);
  }

  @UseGuards(JwtAuthGuard)
  @Get("student-context/:partId")
  getStudentLiveContext(@Param("partId") partId: string, @Request() req: any) {
    return this.lessonsService.getStudentLiveContext(req.user.id, partId);
  }

  @Get(":sessionId/summary")
  getLessonSummary(@Param("sessionId") sessionId: string) {
    return this.lessonsService.getLessonSummary(sessionId);
  }

  @Post("presence")
  updatePresence(
    @Body() body: { sessionId: string; userId: string; state: string; codeSnapshot?: string }
  ) {
    return this.lessonsService.updatePresence(body);
  }
}
