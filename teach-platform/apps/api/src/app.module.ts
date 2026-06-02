import { Module } from "@nestjs/common";
import { CoursesModule } from "./courses/courses.module";
import { HelpModule } from "./help/help.module";
import { LessonsModule } from "./lessons/lessons.module";
import { ProgressModule } from "./progress/progress.module";
import { PromptsModule } from "./prompts/prompts.module";
import { StudentsModule } from "./students/students.module";

import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from './auth/auth.module';
import { SandboxModule } from './sandbox/sandbox.module';
import { HomeworkModule } from './homework/homework.module';

@Module({
  imports: [
    PrismaModule,
    StudentsModule, 
    CoursesModule, 
    ProgressModule, 
    LessonsModule, 
    HelpModule, 
    PromptsModule, 
    AuthModule, 
    SandboxModule,
    HomeworkModule
  ]
})
export class AppModule {}

