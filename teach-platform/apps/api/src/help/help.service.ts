import { Injectable, NotFoundException } from "@nestjs/common";
import { helpRequests } from "../common/seed-data";

@Injectable()
export class HelpService {
  listOpenRequests() {
    return helpRequests.filter((request) => request.status === "open");
  }

  answerRequest(helpRequestId: string, response: string) {
    const request = helpRequests.find((item) => item.id === helpRequestId);
    if (!request) {
      throw new NotFoundException(`Help request ${helpRequestId} was not found`);
    }
    request.status = "answered";
    return { ...request, response };
  }
}

