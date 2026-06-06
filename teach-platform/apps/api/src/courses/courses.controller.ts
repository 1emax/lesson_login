import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, Request, UseGuards } from "@nestjs/common";
import { CoursesService } from "./courses.service";
import { SandboxLanguage } from "../sandbox/sandbox.service";
import { ProgressStatus, StepType } from "@prisma/client";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { TeacherGuard } from "../auth/teacher.guard";

@Controller("courses")
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  listCourses(@Request() req: any) {
    return this.coursesService.listCourses(req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Get("parts/:partId")
  getPart(@Param("partId") partId: string, @Request() req: any) {
    return this.coursesService.getPart(partId, req.user);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Get(":courseId/teacher-overview")
  getTeacherCourseOverview(@Param("courseId") courseId: string): Promise<unknown> {
    return this.coursesService.getTeacherCourseOverview(courseId);
  }

  @UseGuards(JwtAuthGuard)
  @Get(":courseId")
  getCourse(@Param("courseId") courseId: string, @Request() req: any) {
    return this.coursesService.getCourse(courseId, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Get(":courseId/progress/me")
  getMyProgress(@Param("courseId") courseId: string, @Request() req: any) {
    return this.coursesService.getProgress(req.user.id, courseId);
  }

  @UseGuards(JwtAuthGuard)
  @Get(":courseId/progress/:userId")
  getProgress(@Param("courseId") courseId: string, @Param("userId") userId: string, @Request() req: any) {
    if (req.user.role !== "TEACHER" && req.user.id !== userId) {
      throw new ForbiddenException("Students can only read their own progress");
    }

    return this.coursesService.getProgress(userId, courseId);
  }

  @UseGuards(JwtAuthGuard)
  @Post("progress/:partId")
  updateProgress(
    @Param("partId") partId: string, 
    @Body("status") status: ProgressStatus,
    @Request() req: any
  ) {
    return this.coursesService.updateProgress(req.user.id, partId, status);
  }

  @UseGuards(JwtAuthGuard)
  @Post(":partId/steps/:stepId/submit")
  submitStep(
    @Param("partId") partId: string,
    @Param("stepId") stepId: string,
    @Request() req: any,
    @Body("code") code?: string,
    @Body("language") language?: SandboxLanguage,
    @Body("selectedAnswer") selectedAnswer?: string,
    @Body("isCorrect") isCorrect?: boolean,
    @Body("result") result?: string
  ) {
    return this.coursesService.submitStep({
      userId: req.user.id,
      partId,
      stepId,
      code,
      language,
      selectedAnswer,
      clientMarkedCorrect: isCorrect,
      clientResult: result,
      userRole: req.user.role,
    });
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post()
  createCourse(@Body() payload: { title: string; icon?: string; description?: string }) {
    return this.coursesService.createCourse(payload);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post(":courseId/themes")
  createTheme(
    @Param("courseId") courseId: string,
    @Body() payload: { title: string }
  ) {
    return this.coursesService.createTheme(courseId, payload);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("themes/:themeId/parts")
  createPart(
    @Param("themeId") themeId: string,
    @Body() payload: { title: string }
  ) {
    return this.coursesService.createPart(themeId, payload);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("parts/:partId/steps")
  createStep(
    @Param("partId") partId: string,
    @Body() payload: { type?: StepType; contentJson?: string; exerciseJson?: string | null; published?: boolean }
  ) {
    return this.coursesService.createStep(partId, payload);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Patch(":courseId")
  updateCourse(
    @Param("courseId") courseId: string,
    @Body() payload: { title?: string; icon?: string; description?: string }
  ) {
    return this.coursesService.updateCourse(courseId, payload);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Patch("parts/:partId")
  updatePart(
    @Param("partId") partId: string,
    @Body() payload: { title?: string; stepsCount?: number }
  ) {
    return this.coursesService.updatePart(partId, payload);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Patch("steps/:stepId")
  updateStep(
    @Param("stepId") stepId: string,
    @Body() payload: { type?: StepType; contentJson?: string; exerciseJson?: string | null; published?: boolean }
  ) {
    return this.coursesService.updateStep(stepId, payload);
  }
}
