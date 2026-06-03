import { Body, Controller, ForbiddenException, Get, Param, Post, Request, UseGuards } from "@nestjs/common";
import { HomeworkService } from "./homework.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { TeacherGuard } from "../auth/teacher.guard";

interface CreateHomeworkBody {
  title: string;
  courseId: string;
  deadline?: string;
  tasksJson: string;
}

@Controller("homework")
export class HomeworkController {
  constructor(private readonly homeworkService: HomeworkService) {}

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post()
  createHomework(@Body() body: CreateHomeworkBody) {
    return this.homeworkService.createHomework(body);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Get("draft/:groupId")
  createDraftForGroup(@Param("groupId") groupId: string) {
    return this.homeworkService.createDraftForGroup(groupId);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Get("course/:courseId")
  listHomeworkForCourse(@Param("courseId") courseId: string) {
    return this.homeworkService.listHomeworkForCourse(courseId);
  }

  @UseGuards(JwtAuthGuard)
  @Get("student/me")
  listHomeworkForCurrentStudent(@Request() req: any) {
    return this.homeworkService.listHomeworkForStudent(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Get("student/:userId")
  listHomeworkForStudent(@Param("userId") userId: string, @Request() req: any) {
    if (req.user.role !== 'TEACHER' && req.user.id !== userId) {
      throw new ForbiddenException('Students can only read their own homework');
    }

    return this.homeworkService.listHomeworkForStudent(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(":homeworkId/submit")
  submitHomework(
    @Param("homeworkId") homeworkId: string,
    @Request() req: any,
    @Body("answersJson") answersJson: string,
    @Body("score") score?: number
  ) {
    return this.homeworkService.submitHomework(homeworkId, req.user.id, answersJson, score);
  }
}
