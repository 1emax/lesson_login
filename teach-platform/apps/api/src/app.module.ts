import { Module } from "@nestjs/common";
import { CoursesModule } from "./courses/courses.module";
import { HelpModule } from "./help/help.module";
import { LessonsModule } from "./lessons/lessons.module";
import { ProgressModule } from "./progress/progress.module";
import { PromptsModule } from "./prompts/prompts.module";
import { StudentsModule } from "./students/students.module";

@Module({
  imports: [StudentsModule, CoursesModule, ProgressModule, LessonsModule, HelpModule, PromptsModule]
})
export class AppModule {}

