export type StudentState =
  | "exploring"
  | "stuck"
  | "blocked"
  | "fast"
  | "fragile_success"
  | "silent_idle"
  | "done_but_shallow";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: "student" | "teacher" | "admin";
  initials: string;
  approved: boolean;
}

export interface CourseRecord {
  id: string;
  title: string;
  progressPercent: number;
  currentTheme: string;
}

export interface RuntimeRecord {
  userId: string;
  state: StudentState;
  currentPart: string;
  currentStep: string;
  timeOnStepMinutes: number;
  attempts: number;
  lastError?: string;
  weakConcepts: string[];
}

export interface HelpRequestRecord {
  id: string;
  studentId: string;
  stepTitle: string;
  message: string;
  codeSnapshot: string;
  status: "open" | "answered";
}

export interface PromptTemplateRecord {
  code: string;
  name: string;
  category: "content" | "homework" | "lesson" | "competition";
  activeVersion: number;
  qualityScore: number;
}

