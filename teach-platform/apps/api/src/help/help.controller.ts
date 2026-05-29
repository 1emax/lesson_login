import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { HelpService } from "./help.service";

interface AnswerHelpBody {
  response: string;
}

@Controller("help")
export class HelpController {
  constructor(private readonly helpService: HelpService) {}

  @Get("open")
  listOpenRequests() {
    return this.helpService.listOpenRequests();
  }

  @Post(":helpRequestId/answer")
  answerRequest(@Param("helpRequestId") helpRequestId: string, @Body() body: AnswerHelpBody) {
    return this.helpService.answerRequest(helpRequestId, body.response);
  }
}

