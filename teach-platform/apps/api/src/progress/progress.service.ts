import { Injectable } from "@nestjs/common";

@Injectable()
export class ProgressService {
  getStudentProgress(studentId: string) {
    return {
      studentId,
      courseId: "python",
      completedParts: 18,
      totalParts: 25,
      weakConcepts: ["об'єкти", "виклик функції"],
      currentPartId: "objects-create"
    };
  }
}

