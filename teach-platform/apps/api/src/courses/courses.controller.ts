import { Controller, Get, Param, Post, Body } from "@nestjs/common";
import { CoursesService } from "./courses.service";

@Controller("courses")
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  listCourses() {
    return this.coursesService.listCourses();
  }

  @Get(":courseId")
  getCourse(@Param("courseId") courseId: string) {
    return this.coursesService.getCourse(courseId);
  }

  @Get(":courseId/progress/:userId")
  getProgress(@Param("courseId") courseId: string, @Param("userId") userId: string) {
    return this.coursesService.getProgress(userId, courseId);
  }

  @Post("progress/:partId")
  updateProgress(
    @Param("partId") partId: string, 
    @Body("userId") userId: string,
    @Body("status") status: any
  ) {
    return this.coursesService.updateProgress(userId, partId, status);
  }
  @Post(":partId/steps/:stepId/submit")
  submitStep(
    @Param("partId") partId: string,
    @Param("stepId") stepId: string,
    @Body("userId") userId: string,
    @Body("code") code: string,
    @Body("isCorrect") isCorrect: boolean,
    @Body("result") result: string
  ) {
    return this.coursesService.submitStep(userId, stepId, code, isCorrect, result);
  }

  @Get("parts/:partId")
  getPart(@Param("partId") partId: string) {
    return this.coursesService.getPart(partId);
  }

  @Post()
  createCourse(@Body() payload: { title: string; icon?: string; description?: string }) {
    return this.coursesService.createCourse(payload);
  }
}

