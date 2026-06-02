import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { HelpService } from "./help.service";

interface AnswerHelpBody {
  response: string;
}

interface CreateHelpBody {
  userId: string;
  partId?: string;
  stepId?: string;
  message: string;
}

@Controller("help")
export class HelpController {
  constructor(private readonly helpService: HelpService) {}

  @Get("open")
  listOpenRequests() {
    return this.helpService.listOpenRequests();
  }

  @Post("create")
  createRequest(@Body() body: CreateHelpBody) {
    return this.helpService.createRequest(body.userId, body.message, body.partId, body.stepId);
  }

  @Post(":helpRequestId/answer")
  answerRequest(@Param("helpRequestId") helpRequestId: string, @Body() body: AnswerHelpBody) {
    return this.helpService.answerRequest(helpRequestId, body.response);
  }
}

