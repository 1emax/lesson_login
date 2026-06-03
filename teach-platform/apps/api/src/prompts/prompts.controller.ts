import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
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
}
