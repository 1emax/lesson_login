import { Injectable } from "@nestjs/common";
import { users } from "../common/seed-data";

@Injectable()
export class StudentsService {
  listStudents() {
    return users.filter((user) => user.role === "student");
  }

  listPendingApprovals() {
    return users.filter((user) => user.role === "student" && !user.approved);
  }
}

