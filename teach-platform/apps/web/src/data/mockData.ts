import type {
  Course,
  Group,
  HelpRequest,
  SkillGateTask,
  StudentRuntime,
  UnlockRequest,
  User
} from "@/types/domain";

export const users: User[] = [
  {
    id: "student-masha",
    name: "Маша",
    email: "masha@example.com",
    role: "student",
    initials: "МК",
    approved: true,
    locale: "uk"
  },
  {
    id: "teacher-inna",
    name: "Інна",
    email: "inna@example.com",
    role: "teacher",
    initials: "ІВ",
    approved: true,
    locale: "uk"
  },
  {
    id: "student-petro",
    name: "Петро",
    email: "petro@example.com",
    role: "student",
    initials: "ПК",
    approved: true,
    locale: "uk"
  },
  {
    id: "student-olya",
    name: "Оля",
    email: "olya@example.com",
    role: "student",
    initials: "ОС",
    approved: true,
    locale: "uk"
  },
  {
    id: "student-dima",
    name: "Діма",
    email: "dima@example.com",
    role: "student",
    initials: "ДМ",
    approved: true,
    locale: "uk"
  },
  {
    id: "student-oleh",
    name: "Олег",
    email: "oleh@example.com",
    role: "student",
    initials: "ОП",
    approved: true,
    locale: "uk"
  }
];

export const courses: Course[] = [
  {
    id: "python",
    title: "Python",
    icon: "PY",
    progressPercent: 72,
    currentTheme: "Об'єкти",
    completedParts: 18,
    totalParts: 25,
    themes: [
      {
        id: "variables",
        title: "Змінні",
        status: "completed",
        parts: [
          {
            id: "variables-intro",
            title: "Що таке змінна",
            subtitle: "Зберігання даних у пам'яті",
            status: "completed",
            progressPercent: 100,
            newConcept: "variable",
            requiredConcepts: [],
            excludedConcepts: ["functions", "objects"],
            conceptLoad: { new: 1, review: 0, advanced: 0, level: "safe" },
            steps: []
          },
          {
            id: "variables-change",
            title: "Зміна значень",
            subtitle: "Чому значення не оновлюються магічно",
            status: "completed",
            progressPercent: 100,
            newConcept: "reassignment",
            requiredConcepts: ["variable"],
            excludedConcepts: ["objects"],
            conceptLoad: { new: 1, review: 1, advanced: 0, level: "safe" },
            steps: []
          }
        ]
      },
      {
        id: "functions",
        title: "Функції",
        status: "completed",
        parts: [
          {
            id: "functions-call",
            title: "Визначення та виклик",
            subtitle: "Функція існує, але не працює, поки її не викликати",
            status: "completed",
            progressPercent: 100,
            newConcept: "function call",
            requiredConcepts: ["variable"],
            excludedConcepts: ["methods"],
            conceptLoad: { new: 1, review: 2, advanced: 0, level: "safe" },
            steps: []
          }
        ]
      },
      {
        id: "objects",
        title: "Об'єкти",
        status: "current",
        parts: [
          {
            id: "objects-read",
            title: "Що таке об'єкт",
            subtitle: "Одна річ з підписаними властивостями",
            status: "completed",
            progressPercent: 100,
            newConcept: "object property",
            requiredConcepts: ["variable", "data types"],
            excludedConcepts: ["methods", "arrays"],
            conceptLoad: { new: 1, review: 2, advanced: 0, level: "safe" },
            steps: []
          },
          {
            id: "objects-create",
            title: "Створення об'єктів",
            subtitle: "Крок 3 з 7, створення dog",
            status: "in_progress",
            progressPercent: 43,
            newConcept: "object literal",
            requiredConcepts: ["variable", "string", "number"],
            excludedConcepts: ["methods", "arrays", "localStorage"],
            conceptLoad: { new: 1, review: 3, advanced: 0, level: "safe" },
            steps: [
              {
                id: "object-explain",
                type: "explanation",
                title: "Коробка з підписаними відділеннями",
                content: "Об'єкт групує значення, які описують одну річ."
              },
              {
                id: "object-example",
                type: "example",
                title: "Приклад cat",
                content: "Подивись, як ми читаємо cat.name та cat.age."
              },
              {
                id: "object-practice",
                type: "practice",
                title: "Створи dog",
                content: "Створи об'єкт dog з name, age, breed."
              },
              {
                id: "object-gate",
                type: "skill_gate",
                title: "Чи готові змінні?",
                content: "Перед методами перевіримо базу."
              }
            ]
          },
          {
            id: "objects-change",
            title: "Зміна полів",
            subtitle: "Завершіть попередню частину",
            status: "locked",
            progressPercent: 0,
            newConcept: "property assignment",
            requiredConcepts: ["object literal"],
            excludedConcepts: ["methods"],
            conceptLoad: { new: 1, review: 2, advanced: 0, level: "safe" },
            steps: []
          },
          {
            id: "objects-methods",
            title: "Методи об'єкта",
            subtitle: "Функція всередині об'єкта",
            status: "locked",
            progressPercent: 0,
            newConcept: "object method",
            requiredConcepts: ["object literal", "function call"],
            excludedConcepts: ["classes"],
            conceptLoad: { new: 1, review: 3, advanced: 1, level: "high" },
            steps: []
          }
        ]
      },
      {
        id: "loops",
        title: "Цикли",
        status: "locked",
        parts: [
          {
            id: "loops-for",
            title: "Цикл for",
            subtitle: "Завершіть тему Об'єкти",
            status: "locked",
            progressPercent: 0,
            newConcept: "for loop",
            requiredConcepts: ["variable", "condition"],
            excludedConcepts: ["nested loops"],
            conceptLoad: { new: 1, review: 3, advanced: 0, level: "safe" },
            steps: []
          }
        ]
      }
    ]
  },
  {
    id: "web",
    title: "Web Front-end",
    icon: "WEB",
    progressPercent: 15,
    currentTheme: "CSS основи",
    completedParts: 3,
    totalParts: 20,
    themes: []
  }
];

export const skillGateTasks: SkillGateTask[] = [
  {
    id: "gate-variables-1",
    concept: "variables",
    code: "let age = 12;\nage = age + 1;",
    question: "Яке значення має age після другого рядка?",
    options: ["12", "13", "1", "121"],
    answer: "13",
    explanation: "Другий рядок бере старе значення 12, додає 1 і записує назад у age."
  },
  {
    id: "gate-functions-1",
    concept: "function call",
    code: "function sayHi() {\n  console.log('Hi');\n}",
    question: "Скільки разів надрукується Hi без виклику sayHi()?",
    options: ["0", "1", "2", "Помилка"],
    answer: "0",
    explanation: "Оголошення функції тільки створює рецепт. Він не запускається сам."
  },
  {
    id: "gate-objects-1",
    concept: "object property",
    code: "const cat = {\n  name: 'Барсік',\n  age: 3\n};",
    question: "Що поверне cat.name?",
    options: ["cat", "name", "Барсік", "3"],
    answer: "Барсік",
    explanation: "cat.name читає значення поля name в об'єкті cat."
  }
];

export const groups: Group[] = [
  {
    id: "group-python-a",
    name: "Python — Група А",
    courseId: "python",
    studentIds: ["student-masha", "student-petro", "student-olya", "student-dima", "student-oleh"],
    currentTheme: "Об'єкти",
    lastLessonLabel: "вчора"
  },
  {
    id: "group-web-b",
    name: "Web Front-end — Група Б",
    courseId: "web",
    studentIds: ["student-masha", "student-dima"],
    currentTheme: "JavaScript основи",
    lastLessonLabel: "3 дні тому"
  }
];

export const liveStudents: StudentRuntime[] = [
  {
    userId: "student-petro",
    state: "blocked",
    currentPart: "Створення об'єктів",
    currentStep: "Практика: dog",
    timeOnStepMinutes: 18,
    attempts: 5,
    lastError: "SyntaxError: пропущена кома",
    codeSnapshot: "const dog = {\n  name: \"Бєлка\"\n  age: 5\n  breed: \"Хаскі\"\n};",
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
    userId: "student-dima",
    state: "exploring",
    currentPart: "Створення об'єктів",
    currentStep: "Зміна значень",
    timeOnStepMinutes: 8,
    attempts: 2,
    weakConcepts: ["об'єкти"]
  },
  {
    userId: "student-masha",
    state: "fast",
    currentPart: "Методи об'єкта",
    currentStep: "Розширення",
    timeOnStepMinutes: 3,
    attempts: 1,
    weakConcepts: []
  },
  {
    userId: "student-oleh",
    state: "silent_idle",
    currentPart: "Створення об'єктів",
    currentStep: "Крок 3",
    timeOnStepMinutes: 6,
    attempts: 1,
    weakConcepts: ["undefined змінна"]
  }
];

export const helpRequests: HelpRequest[] = [
  {
    id: "help-petro-comma",
    studentId: "student-petro",
    stepTitle: "Створення об'єкта",
    message: "Не розумію чому помилка з комою",
    codeSnapshot: "const dog = {\n  name: \"Бєлка\"\n  age: 5\n  breed: \"Хаскі\"\n};",
    status: "open",
    createdLabel: "5 хв тому"
  }
];

export const unlockRequests: UnlockRequest[] = [
  {
    id: "unlock-petro-loops",
    studentId: "student-petro",
    partId: "loops-for",
    message: "Я вже вчив цикли раніше",
    status: "pending"
  }
];

export const skillMatrix = [
  { concept: "Змінні", scores: [3, 3, 2, 3, 3] },
  { concept: "Функції", scores: [3, 2, 1, 2, 2] },
  { concept: "Об'єкти", scores: [2, 1, 1, 2, 1] },
  { concept: "DOM", scores: [3, 3, 2, 3, 3] },
  { concept: "Цикли", scores: [3, 2, 2, 3, 2] }
];

