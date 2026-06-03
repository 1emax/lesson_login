import { Body, Controller, Get, Param, Post, Request, UseGuards } from "@nestjs/common";
import { LessonsService } from "./lessons.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { TeacherGuard } from "../auth/teacher.guard";

@Controller("lessons")
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Get("live/:groupId")
  getLiveLesson(@Param("groupId") groupId: string) {
    return this.lessonsService.getLiveLesson(groupId);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("start/:groupId")
  startLesson(@Param("groupId") groupId: string) {
    return this.lessonsService.startLesson(groupId);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("end/:sessionId")
  endLesson(@Param("sessionId") sessionId: string) {
    return this.lessonsService.endLesson(sessionId);
  }

  @UseGuards(JwtAuthGuard)
  @Get("student-context/:partId")
  getStudentLiveContext(@Param("partId") partId: string, @Request() req: any) {
    return this.lessonsService.getStudentLiveContext(req.user.id, partId);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Get(":sessionId/summary")
  getLessonSummary(@Param("sessionId") sessionId: string) {
    return this.lessonsService.getLessonSummary(sessionId);
  }

  @UseGuards(JwtAuthGuard)
  @Post("presence")
  updatePresence(
    @Body() body: { sessionId: string; state: string; codeSnapshot?: string },
    @Request() req: any
  ) {
    return this.lessonsService.updatePresence({
      sessionId: body.sessionId,
      userId: req.user.id,
      state: body.state,
      codeSnapshot: body.codeSnapshot
    });
  }
}
