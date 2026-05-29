import { Injectable, NotFoundException } from "@nestjs/common";
import { courses } from "../common/seed-data";

@Injectable()
export class CoursesService {
  listCourses() {
    return courses;
  }

  getCourse(courseId: string) {
    const course = courses.find((item) => item.id === courseId);
    if (!course) {
      throw new NotFoundException(`Course ${courseId} was not found`);
    }
    return course;
  }
}

