import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { LessonsService } from "./lessons.service";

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
