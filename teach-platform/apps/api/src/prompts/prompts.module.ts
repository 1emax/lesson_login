import { Module } from "@nestjs/common";
import { PromptsController } from "./prompts.controller";
import { PromptsService } from "./prompts.service";
import { AiService } from "./ai.service";
import { ThemePlanService } from "./theme-plan.service";

import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [PromptsController],
  providers: [PromptsService, AiService, ThemePlanService],
  exports: [PromptsService, AiService, ThemePlanService]
})
export class PromptsModule {}

