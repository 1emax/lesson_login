import { Module } from "@nestjs/common";
import { LessonsController } from "./lessons.controller";
import { LessonsService } from "./lessons.service";
import { LessonsGateway } from "./lessons.gateway";

@Module({
  controllers: [LessonsController],
  providers: [LessonsService, LessonsGateway]
})
export class LessonsModule {}

