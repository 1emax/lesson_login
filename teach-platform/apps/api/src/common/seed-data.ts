import type { CourseRecord, HelpRequestRecord, PromptTemplateRecord, RuntimeRecord, UserRecord } from "./domain.types";

export const users: UserRecord[] = [
  { id: "teacher-inna", name: "Інна", email: "inna@example.com", role: "teacher", initials: "ІВ", approved: true },
  { id: "student-masha", name: "Маша", email: "masha@example.com", role: "student", initials: "МК", approved: true },
  { id: "student-petro", name: "Петро", email: "petro@example.com", role: "student", initials: "ПК", approved: true },
  { id: "student-olya", name: "Оля", email: "olya@example.com", role: "student", initials: "ОС", approved: true },
  { id: "student-dima", name: "Діма", email: "dima@example.com", role: "student", initials: "ДМ", approved: true },
  { id: "student-oleh", name: "Олег", email: "oleh@example.com", role: "student", initials: "ОП", approved: true }
];

export const courses: CourseRecord[] = [
  { id: "python", title: "Python", progressPercent: 72, currentTheme: "Об'єкти" },
  { id: "web", title: "Web Front-end", progressPercent: 15, currentTheme: "CSS основи" }
];

export const liveRuntime: RuntimeRecord[] = [
  {
    userId: "student-petro",
    state: "blocked",
    currentPart: "Створення об'єктів",
    currentStep: "Практика dog",
    timeOnStepMinutes: 18,
    attempts: 5,
    lastError: "SyntaxError: пропущена кома",
    weakConcepts: ["синтаксис об'єкта", "коми"]
  },
  {
    userId: "student-olya",
    state: "stuck",
    currentPart: "Читання властивостей",
    currentStep: "Checkpoint",
    timeOnStepMinutes: 12,
    attempts: 4,
    lastError: "undefined is not a function",
    weakConcepts: ["виклик функції"]
  },
  {
    userId: "student-masha",
    state: "fast",
    currentPart: "Методи об'єкта",
    currentStep: "Розширення",
    timeOnStepMinutes: 3,
    attempts: 1,
    weakConcepts: []
  }
];

export const helpRequests: HelpRequestRecord[] = [
  {
    id: "help-petro-comma",
    studentId: "student-petro",
    stepTitle: "Створення об'єкта",
    message: "Не розумію чому помилка з комою",
    codeSnapshot: "const dog = {\n  name: \"Бєлка\"\n  age: 5\n};",
    status: "open"
  }
];

export const promptTemplates: PromptTemplateRecord[] = [
  { code: "P-01", name: "План теми", category: "content", activeVersion: 2, qualityScore: 81 },
  { code: "P-02", name: "Генерація частини", category: "content", activeVersion: 3, qualityScore: 87 },
  { code: "P-07", name: "Групове домашнє завдання", category: "homework", activeVersion: 2, qualityScore: 74 },
  { code: "P-10", name: "Пояснення помилки", category: "lesson", activeVersion: 1, qualityScore: 91 }
];

