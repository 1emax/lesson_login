import { defineStore } from "pinia";
import { computed, ref } from "vue";
import {
  courses,
  groups,
  helpRequests,
  liveStudents,
  skillGateTasks,
  skillMatrix,
  unlockRequests,
  users
} from "@/data/mockData";
import type { Locale, PracticeResult, ThemePreference, UserRole } from "@/types/domain";

export const useAppStore = defineStore("app", () => {
  const locale = ref<Locale>((localStorage.getItem("skillforge-locale") as Locale) || "uk");
  const theme = ref<ThemePreference>((localStorage.getItem("skillforge-theme") as ThemePreference) || "dark");
  const activeRole = ref<UserRole>("student");
  const currentStepIndex = ref(2);
  const hintsRevealed = ref(0);
  const attempts = ref(0);
  const lastPracticeResult = ref<PracticeResult | null>(null);
  const selectedGateAnswers = ref<Record<string, string>>({});
  const helpDraft = ref("");
  const helpSent = ref(false);

  document.documentElement.lang = locale.value;

  const currentStudent = computed(() => users.find((user) => user.id === "student-masha") ?? users[0]);
  const teacher = computed(() => users.find((user) => user.id === "teacher-inna") ?? users[0]);
  const pythonCourse = computed(() => courses.find((course) => course.id === "python") ?? courses[0]);
  const currentPart = computed(() =>
    pythonCourse.value.themes.flatMap((theme) => theme.parts).find((part) => part.id === "objects-create")
  );

  function setLocale(nextLocale: Locale) {
    locale.value = nextLocale;
    localStorage.setItem("skillforge-locale", nextLocale);
    document.documentElement.lang = nextLocale;
  }

  function toggleTheme() {
    theme.value = theme.value === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme.value;
    localStorage.setItem("skillforge-theme", theme.value);
    localStorage.setItem("theme", theme.value);
  }

  function setRole(role: UserRole) {
    activeRole.value = role;
  }

  function revealHint() {
    hintsRevealed.value = Math.min(hintsRevealed.value + 1, 3);
  }

  function answerGate(taskId: string, answer: string) {
    selectedGateAnswers.value = { ...selectedGateAnswers.value, [taskId]: answer };
  }

  function runPractice(code: string) {
    attempts.value += 1;
    lastPracticeResult.value = checkDogObject(code);
  }

  function requestHelp(message: string) {
    helpDraft.value = message;
    helpSent.value = true;
  }

  function nextStep() {
    currentStepIndex.value = Math.min(currentStepIndex.value + 1, 6);
  }

  function previousStep() {
    currentStepIndex.value = Math.max(currentStepIndex.value - 1, 0);
  }

  return {
    attempts,
    activeRole,
    courses,
    currentPart,
    currentStepIndex,
    currentStudent,
    groups,
    helpDraft,
    helpRequests,
    helpSent,
    hintsRevealed,
    lastPracticeResult,
    liveStudents,
    locale,
    pythonCourse,
    selectedGateAnswers,
    skillGateTasks,
    skillMatrix,
    teacher,
    theme,
    unlockRequests,
    users,
    answerGate,
    nextStep,
    previousStep,
    requestHelp,
    revealHint,
    runPractice,
    setLocale,
    setRole,
    toggleTheme
  };
});

function checkDogObject(code: string): PracticeResult {
  if (!/const\s+dog\s*=|let\s+dog\s*=/.test(code)) {
    return {
      ok: false,
      output: "",
      errorType: "missing_object",
      friendlyMessage: "Створи об'єкт з назвою dog: const dog = { ... }."
    };
  }

  if (/name\s*:\s*["'][^"']+["']\s*\n\s*age\s*:/.test(code)) {
    return {
      ok: false,
      output: "SyntaxError: Unexpected identifier 'age'",
      errorType: "missing_comma",
      friendlyMessage: "Після поля name потрібна кома, бо далі починається нове поле age."
    };
  }

  const requiredProperties = ["name", "age", "breed"];
  const missing = requiredProperties.find((property) => !new RegExp(`${property}\\s*:`).test(code));
  if (missing) {
    return {
      ok: false,
      output: "",
      errorType: "missing_property",
      friendlyMessage: `Не вистачає поля ${missing}. Об'єкт dog має містити name, age і breed.`
    };
  }

  if (!/console\.log\s*\(\s*dog\.name\s*\)/.test(code)) {
    return {
      ok: false,
      output: "",
      errorType: "missing_log",
      friendlyMessage: "Після створення об'єкта виведи dog.name через console.log(dog.name)."
    };
  }

  const nameMatch = code.match(/name\s*:\s*["']([^"']+)["']/);
  return {
    ok: true,
    output: nameMatch?.[1] ?? "dog.name",
    friendlyMessage: "Готово. Об'єкт створений, потрібні поля є, dog.name виведено."
  };
}
