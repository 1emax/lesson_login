import { Controller, Get, Param, Post, Body, Patch } from "@nestjs/common";
import { CoursesService } from "./courses.service";
import { SandboxLanguage } from "../sandbox/sandbox.service";
import { ProgressStatus, StepType } from "@prisma/client";

@Controller("courses")
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  listCourses() {
    return this.coursesService.listCourses();
  }

  @Get("parts/:partId")
  getPart(@Param("partId") partId: string) {
    return this.coursesService.getPart(partId);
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
    @Body("status") status: ProgressStatus
  ) {
    return this.coursesService.updateProgress(userId, partId, status);
  }
  @Post(":partId/steps/:stepId/submit")
  submitStep(
    @Param("partId") partId: string,
    @Param("stepId") stepId: string,
    @Body("userId") userId: string,
    @Body("code") code?: string,
    @Body("language") language?: SandboxLanguage,
    @Body("selectedAnswer") selectedAnswer?: string,
    @Body("isCorrect") isCorrect?: boolean,
    @Body("result") result?: string
  ) {
    return this.coursesService.submitStep({
      userId,
      stepId,
      code,
      language,
      selectedAnswer,
      clientMarkedCorrect: isCorrect,
      clientResult: result,
    });
  }

  @Post()
  createCourse(@Body() payload: { title: string; icon?: string; description?: string }) {
    return this.coursesService.createCourse(payload);
  }

  @Post(":courseId/themes")
  createTheme(
    @Param("courseId") courseId: string,
    @Body() payload: { title: string }
  ) {
    return this.coursesService.createTheme(courseId, payload);
  }

  @Post("themes/:themeId/parts")
  createPart(
    @Param("themeId") themeId: string,
    @Body() payload: { title: string }
  ) {
    return this.coursesService.createPart(themeId, payload);
  }

  @Post("parts/:partId/steps")
  createStep(
    @Param("partId") partId: string,
    @Body() payload: { type?: StepType; contentJson?: string; exerciseJson?: string | null; published?: boolean }
  ) {
    return this.coursesService.createStep(partId, payload);
  }

  @Patch(":courseId")
  updateCourse(
    @Param("courseId") courseId: string,
    @Body() payload: { title?: string; icon?: string; description?: string }
  ) {
    return this.coursesService.updateCourse(courseId, payload);
  }

  @Patch("parts/:partId")
  updatePart(
    @Param("partId") partId: string,
    @Body() payload: { title?: string; stepsCount?: number }
  ) {
    return this.coursesService.updatePart(partId, payload);
  }

  @Patch("steps/:stepId")
  updateStep(
    @Param("stepId") stepId: string,
    @Body() payload: { type?: StepType; contentJson?: string; exerciseJson?: string | null; published?: boolean }
  ) {
    return this.coursesService.updateStep(stepId, payload);
  }
}
