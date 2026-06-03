import { Body, Controller, ForbiddenException, Get, Param, Post, Request, UseGuards } from "@nestjs/common";
import { HelpService } from "./help.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

interface AnswerHelpBody {
  response: string;
}

interface CreateHelpBody {
  partId?: string;
  stepId?: string;
  message: string;
}

@Controller("help")
export class HelpController {
  constructor(private readonly helpService: HelpService) {}

  @UseGuards(JwtAuthGuard)
  @Get("open")
  listOpenRequests(@Request() req: any) {
    if (req.user.role !== "TEACHER") {
      throw new ForbiddenException("Only teachers can list open help requests");
    }

    return this.helpService.listOpenRequests();
  }

  @UseGuards(JwtAuthGuard)
  @Post("create")
  createRequest(@Request() req: any, @Body() body: CreateHelpBody) {
    return this.helpService.createRequest(req.user.id, body.message, body.partId, body.stepId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(":helpRequestId/answer")
  answerRequest(
    @Param("helpRequestId") helpRequestId: string,
    @Body() body: AnswerHelpBody,
    @Request() req: any
  ) {
    if (req.user.role !== "TEACHER") {
      throw new ForbiddenException("Only teachers can answer help requests");
    }

    return this.helpService.answerRequest(helpRequestId, body.response);
  }
}
