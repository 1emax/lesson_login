import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { SandboxService } from './sandbox.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('sandbox')
export class SandboxController {
  constructor(private readonly sandboxService: SandboxService) {}

  @UseGuards(JwtAuthGuard)
  @Post('run')
  runCode(@Body('code') code: string) {
    return this.sandboxService.runPython(code);
  }
}
