import { Controller, Get, Param } from "@nestjs/common";
import { LessonsService } from "./lessons.service";

@Controller("lessons")
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Get("live/:groupId")
  getLiveLesson(@Param("groupId") groupId: string) {
    return this.lessonsService.getLiveLesson(groupId);
  }
}

