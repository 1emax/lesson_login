import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { PromptsService } from "./prompts.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { TeacherGuard } from "../auth/teacher.guard";

@Controller("prompts")
export class PromptsController {
  constructor(private readonly promptsService: PromptsService) {}

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("generate-homework")
  generateHomework(@Body() body: { weakConcepts: string[], currentTopic: string }) {
    return this.promptsService.generateHomework(body.weakConcepts, body.currentTopic);
  }

  @UseGuards(JwtAuthGuard)
  @Post("diagnose")
  async diagnose(@Body() body: { code: string; errorMsg?: string; task?: string; taskDescription?: string }) {
    const feedback = await this.promptsService.diagnoseStudentStruggle(
      body.code,
      body.errorMsg || '',
      body.task || body.taskDescription || 'Поточне завдання'
    );
    return { feedback };
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Get("analytics")
  getAnalytics() {
    return this.promptsService.getAnalytics();
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("generation-sets")
  createGenerationSet(@Body() body: {
    scopeType?: string;
    courseId?: string;
    themeId?: string;
    partId?: string;
    variantCount?: number;
    pauseMs?: number;
    teacherComments?: string;
  }) {
    return this.promptsService.createGenerationSet(body);
  }

  @UseGuards(JwtAuthGuard, TeacherGuard)
  @Post("generation-sets/:setId/variants")
  addGenerationVariant(
    @Param("setId") setId: string,
    @Body() body: { teacherComments?: string }
  ) {
    return this.promptsService.addGenerationVariant(setId, body.teacherComments || '');
  }
}
