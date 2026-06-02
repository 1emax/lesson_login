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

  @Get("draft/:groupId")
  createDraftForGroup(@Param("groupId") groupId: string) {
    return this.homeworkService.createDraftForGroup(groupId);
  }

  @Get("course/:courseId")
  listHomeworkForCourse(@Param("courseId") courseId: string) {
    return this.homeworkService.listHomeworkForCourse(courseId);
  }

  @Get("student/:userId")
  listHomeworkForStudent(@Param("userId") userId: string) {
    return this.homeworkService.listHomeworkForStudent(userId);
  }

  @Post(":homeworkId/submit")
  submitHomework(
    @Param("homeworkId") homeworkId: string,
    @Body("userId") userId: string,
    @Body("answersJson") answersJson: string,
    @Body("score") score?: number
  ) {
    return this.homeworkService.submitHomework(homeworkId, userId, answersJson, score);
  }
}
