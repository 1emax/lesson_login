import { Controller, Post, Get, Body } from "@nestjs/common";
import { PromptsService } from "./prompts.service";

@Controller("prompts")
export class PromptsController {
  constructor(private readonly promptsService: PromptsService) {}

  @Post("generate-homework")
  generateHomework(@Body() body: { weakConcepts: string[], currentTopic: string }) {
    return this.promptsService.generateHomework(body.weakConcepts, body.currentTopic);
  }

  @Post("diagnose")
  async diagnose(@Body() body: { code: string; errorMsg?: string; task?: string; taskDescription?: string }) {
    const feedback = await this.promptsService.diagnoseStudentStruggle(
      body.code,
      body.errorMsg || '',
      body.task || body.taskDescription || 'Поточне завдання'
    );
    return { feedback };
  }

  @Get("analytics")
  getAnalytics() {
    return this.promptsService.getAnalytics();
  }
}
