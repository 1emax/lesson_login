import { Injectable } from "@nestjs/common";
import { promptTemplates } from "../common/seed-data";

@Injectable()
export class PromptsService {
  listPromptTemplates() {
    return promptTemplates;
  }
}

