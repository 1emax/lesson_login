import { Injectable } from "@nestjs/common";
import { liveRuntime } from "../common/seed-data";

@Injectable()
export class LessonsService {
  getLiveLesson(groupId: string) {
    return {
      id: `lesson-${groupId}`,
      groupId,
      status: "live",
      startedAt: new Date().toISOString(),
      runtime: liveRuntime
    };
  }
}

