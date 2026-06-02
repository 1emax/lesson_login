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
  diagnose(@Body() body: { code: string, errorMsg: string, task: string }) {
    return this.promptsService.diagnoseStudentStruggle(body.code, body.errorMsg, body.task);
  }

  @Get("analytics")
  getAnalytics() {
    return this.promptsService.getAnalytics();
  }
}

