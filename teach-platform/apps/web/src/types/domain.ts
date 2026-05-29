export type Locale = "uk" | "ru";
export type ThemePreference = "dark" | "light";
export type UserRole = "student" | "teacher" | "admin";

export type StudentState =
  | "exploring"
  | "stuck"
  | "blocked"
  | "fast"
  | "fragile_success"
  | "silent_idle"
  | "done_but_shallow";

export type StepType =
  | "explanation"
  | "example"
  | "practice"
  | "checkpoint"
  | "skill_gate"
  | "repair";

export type PartProgressStatus = "locked" | "unlocked" | "in_progress" | "completed" | "needs_review";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  initials: string;
  approved: boolean;
  locale: Locale;
}

export interface Course {
  id: string;
  title: string;
  icon: string;
  progressPercent: number;
  currentTheme: string;
  completedParts: number;
  totalParts: number;
  themes: Theme[];
}

export interface Theme {
  id: string;
  title: string;
  status: "completed" | "current" | "locked";
  parts: Part[];
}

export interface Part {
  id: string;
  title: string;
  subtitle: string;
  status: PartProgressStatus;
  progressPercent: number;
  steps: Step[];
  conceptLoad: ConceptLoad;
  newConcept: string;
  requiredConcepts: string[];
  excludedConcepts: string[];
}

export interface ConceptLoad {
  new: number;
  review: number;
  advanced: number;
  level: "safe" | "high" | "overloaded";
}

export interface Step {
  id: string;
  type: StepType;
  title: string;
  content: string;
}

export interface SkillGateTask {
  id: string;
  concept: string;
  code: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface StudentRuntime {
  userId: string;
  state: StudentState;
  currentPart: string;
  currentStep: string;
  timeOnStepMinutes: number;
  attempts: number;
  lastError?: string;
  codeSnapshot?: string;
  weakConcepts: string[];
}

export interface Group {
  id: string;
  name: string;
  courseId: string;
  studentIds: string[];
  currentTheme: string;
  lastLessonLabel: string;
}

export interface HelpRequest {
  id: string;
  studentId: string;
  stepTitle: string;
  message: string;
  codeSnapshot: string;
  status: "open" | "answered";
  createdLabel: string;
  response?: string;
}

export interface UnlockRequest {
  id: string;
  studentId: string;
  partId: string;
  message: string;
  status: "pending" | "approved" | "rejected";
}

export interface PracticeResult {
  ok: boolean;
  output: string;
  errorType?: "missing_comma" | "missing_property" | "missing_object" | "missing_log";
  friendlyMessage: string;
}

