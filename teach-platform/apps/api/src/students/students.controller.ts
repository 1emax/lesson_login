import { Controller, Get, Post, Param, Request, UseGuards, Body, Patch } from "@nestjs/common";
import { StudentsService } from "./students.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { TeacherGuard } from "../auth/teacher.guard";

@Controller("students")
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Get()
  listStudents() {
    return this.studentsService.listStudents();
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Get("pending")
  listPendingApprovals() {
    return this.studentsService.listPendingApprovals();
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Get("groups")
  getGroups() {
    return this.studentsService.getGroups();
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Get("dashboard")
  getDashboardData() {
    return this.studentsService.getDashboardData();
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Get("notifications")
  getNotifications() {
    return this.studentsService.getNotifications();
  }

  @UseGuards(JwtAuthGuard)
  @Get("my-progress")
  getStudentProgress(@Request() req: any) {
    return this.studentsService.getStudentProgress(req.user.id);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("approve-user/:id")
  approveUser(@Param("id") id: string) {
    return this.studentsService.approveUser(id);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("groups")
  createGroup(
    @Body() payload: { name: string; courseId?: string; studentIds: string[] }
  ) {
    return this.studentsService.createGroup(payload.name, payload.courseId, payload.studentIds);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Patch("groups/:groupId")
  updateGroup(
    @Param("groupId") groupId: string,
    @Body() payload: { name?: string; courseId?: string | null; studentIds?: string[] }
  ) {
    return this.studentsService.updateGroup(groupId, payload);
  }
}

