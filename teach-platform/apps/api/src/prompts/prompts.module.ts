import { Module } from "@nestjs/common";
import { PromptsController } from "./prompts.controller";
import { PromptsService } from "./prompts.service";
import { AiService } from "./ai.service";

@Module({
  controllers: [PromptsController],
  providers: [PromptsService, AiService],
  exports: [PromptsService, AiService]
})
export class PromptsModule {}

