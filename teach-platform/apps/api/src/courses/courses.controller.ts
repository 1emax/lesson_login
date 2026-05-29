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
}

