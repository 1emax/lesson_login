import { Controller, Get, Post, Param, Request, UseGuards, Body, Patch } from "@nestjs/common";
import { StudentsService } from "./students.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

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

  @Get("groups")
  getGroups() {
    return this.studentsService.getGroups();
  }

  @Get("dashboard")
  getDashboardData() {
    return this.studentsService.getDashboardData();
  }

  @Get("notifications")
  getNotifications() {
    return this.studentsService.getNotifications();
  }

  @UseGuards(JwtAuthGuard)
  @Get("my-progress")
  getStudentProgress(@Request() req: any) {
    return this.studentsService.getStudentProgress(req.user.id);
  }

  @Post("approve-user/:id")
  approveUser(@Param("id") id: string) {
    return this.studentsService.approveUser(id);
  }

  @Post("groups")
  createGroup(
    @Body() payload: { name: string; courseId?: string; studentIds: string[] }
  ) {
    return this.studentsService.createGroup(payload.name, payload.courseId, payload.studentIds);
  }

  @Patch("groups/:groupId")
  updateGroup(
    @Param("groupId") groupId: string,
    @Body() payload: { name?: string; courseId?: string | null; studentIds?: string[] }
  ) {
    return this.studentsService.updateGroup(groupId, payload);
  }
}


