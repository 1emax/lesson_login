import { Injectable } from "@nestjs/common";
import { AiService } from "./ai.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PromptsService {
  constructor(
    private readonly aiService: AiService,
    private readonly prisma: PrismaService
  ) {}

  async getAnalytics() {
    return this.prisma.promptVersion.findMany({
      include: {
        template: true,
        logs: true
      }
    });
  }

  async generateHomework(weakConcepts: string[], currentTopic: string) {
    const prompt = `
      You are an expert programming tutor. 
      The student is currently learning "${currentTopic}". 
      However, they are struggling with these concepts: ${weakConcepts.join(', ')}.
      
      Generate a customized, bite-sized homework task (using JavaScript) that tests their understanding of the current topic while reinforcing their weak concepts.
      
      Return ONLY a JSON object with the following structure:
      {
        "taskDescription": "String describing the task",
        "starterCode": "String of JS code for the student to start with",
        "validationRules": ["Array of strings describing what must be true for the code to pass"]
      }
    `;

    const fallback = {
      taskDescription: `Створіть об'єкт cat, який має властивість name і метод meow(). (Fallback mockup)`,
      starterCode: `const cat = {\n  \n};`,
      validationRules: ["Має бути створено об'єкт cat", "cat.name має існувати"]
    };

    return this.aiService.generateJson(prompt, fallback);
  }

  async diagnoseStudentStruggle(code: string, errorMsg: string, task: string) {
    const prompt = `
      You are a patient programming tutor.
      Task: ${task}
      Student's Code:
      \`\`\`js
      ${code}
      \`\`\`
      Error/Output: ${errorMsg}
      
      The student is stuck. Provide a short, friendly pedagogical hint in Ukrainian. 
      DO NOT give the direct answer or the fixed code. Point them in the right direction.
    `;

    const fallback = "Схоже, ти забув додати властивість або метод. Перевір синтаксис об'єкта! (Fallback)";

    return this.aiService.generateText(prompt, fallback);
  }
}

