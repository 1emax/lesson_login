import { Controller, Get } from "@nestjs/common";
import { StudentsService } from "./students.service";

@Controller("students")
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  listStudents() {
    return this.studentsService.listStudents();
  }

  @Get("pending")
  listPendingApprovals() {
    return this.studentsService.listPendingApprovals();
  }
}

