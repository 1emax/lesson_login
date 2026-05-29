import { Controller, Get, Param } from "@nestjs/common";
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
}

