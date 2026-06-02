import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { HomeworkService } from "./homework.service";

interface CreateHomeworkBody {
  title: string;
  courseId: string;
  deadline?: string;
  tasksJson: string;
}

@Controller("homework")
export class HomeworkController {
  constructor(private readonly homeworkService: HomeworkService) {}

  @Post()
  createHomework(@Body() body: CreateHomeworkBody) {
    return this.homeworkService.createHomework(body);
  }

  @Get("course/:courseId")
  listHomeworkForCourse(@Param("courseId") courseId: string) {
    return this.homeworkService.listHomeworkForCourse(courseId);
  }
}
