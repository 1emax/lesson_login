import { computed } from "vue";
import { useAppStore } from "@/stores/app";

type TranslationKey =
  | "app.name"
  | "nav.student"
  | "nav.teacher"
  | "nav.lesson"
  | "nav.homework"
  | "nav.analytics"
  | "auth.tagline"
  | "auth.login"
  | "auth.register"
  | "auth.email"
  | "auth.password"
  | "auth.name"
  | "auth.waiting"
  | "auth.teacherDemo"
  | "student.welcome"
  | "student.courses"
  | "student.continue"
  | "student.diagnostic"
  | "student.homework"
  | "course.back"
  | "course.requestUnlock"
  | "course.unlockPending"
  | "learning.help"
  | "learning.run"
  | "learning.submit"
  | "learning.hint"
  | "learning.needHelp"
  | "learning.next"
  | "learning.previous"
  | "learning.skillGate"
  | "teacher.dashboard"
  | "teacher.groups"
  | "teacher.startLesson"
  | "teacher.skillMap"
  | "teacher.activity"
  | "lesson.live"
  | "lesson.repairRound"
  | "lesson.helpRequests"
  | "homework.title"
  | "analytics.title"
  | "common.logout"
  | "common.settings"
  | "common.theme"
  | "common.language"
  | "common.back";

const translations: Record<"uk" | "ru", Record<TranslationKey, string>> = {
  uk: {
    "app.name": "SkillForge",
    "nav.student": "Учень",
    "nav.teacher": "Вчитель",
    "nav.lesson": "Живий урок",
    "nav.homework": "ДЗ",
    "nav.analytics": "AI аналітика",
    "auth.tagline": "Платформа для практики, діагностики та живих уроків",
    "auth.login": "Увійти",
    "auth.register": "Зареєструватися",
    "auth.email": "Електронна пошта",
    "auth.password": "Пароль",
    "auth.name": "Ім'я для відображення",
    "auth.waiting": "Після реєстрації акаунт очікує підтвердження вчителя.",
    "auth.teacherDemo": "Вхід як вчитель",
    "student.welcome": "Привіт, Маша",
    "student.courses": "Мої курси",
    "student.continue": "Продовжити",
    "student.diagnostic": "Розминка перед уроком",
    "student.homework": "Домашнє завдання",
    "course.back": "Мої курси",
    "course.requestUnlock": "Запросити",
    "course.unlockPending": "Запит надіслано",
    "learning.help": "Допомога",
    "learning.run": "Запустити",
    "learning.submit": "Відправити",
    "learning.hint": "Підказка",
    "learning.needHelp": "Потрібна допомога",
    "learning.next": "Наступний крок",
    "learning.previous": "Попередній крок",
    "learning.skillGate": "Перевірка навичок",
    "teacher.dashboard": "Панель вчителя",
    "teacher.groups": "Мої групи",
    "teacher.startLesson": "Почати урок",
    "teacher.skillMap": "Карта навичок",
    "teacher.activity": "Активність",
    "lesson.live": "Урок йде",
    "lesson.repairRound": "Ремонтний раунд",
    "lesson.helpRequests": "Запити допомоги",
    "homework.title": "Генерація домашнього завдання",
    "analytics.title": "AI аналітика",
    "common.logout": "Вийти",
    "common.settings": "Налаштування",
    "common.theme": "Тема",
    "common.language": "Мова",
    "common.back": "Назад"
  },
  ru: {
    "app.name": "SkillForge",
    "nav.student": "Ученик",
    "nav.teacher": "Учитель",
    "nav.lesson": "Живой урок",
    "nav.homework": "ДЗ",
    "nav.analytics": "AI аналитика",
    "auth.tagline": "Платформа для практики, диагностики и живых уроков",
    "auth.login": "Войти",
    "auth.register": "Зарегистрироваться",
    "auth.email": "Электронная почта",
    "auth.password": "Пароль",
    "auth.name": "Имя для отображения",
    "auth.waiting": "После регистрации аккаунт ожидает подтверждения учителя.",
    "auth.teacherDemo": "Войти как учитель",
    "student.welcome": "Привет, Маша",
    "student.courses": "Мои курсы",
    "student.continue": "Продолжить",
    "student.diagnostic": "Разминка перед уроком",
    "student.homework": "Домашнее задание",
    "course.back": "Мои курсы",
    "course.requestUnlock": "Запросить",
    "course.unlockPending": "Запрос отправлен",
    "learning.help": "Помощь",
    "learning.run": "Запустить",
    "learning.submit": "Отправить",
    "learning.hint": "Подсказка",
    "learning.needHelp": "Нужна помощь",
    "learning.next": "Следующий шаг",
    "learning.previous": "Предыдущий шаг",
    "learning.skillGate": "Проверка навыков",
    "teacher.dashboard": "Панель учителя",
    "teacher.groups": "Мои группы",
    "teacher.startLesson": "Начать урок",
    "teacher.skillMap": "Карта навыков",
    "teacher.activity": "Активность",
    "lesson.live": "Урок идет",
    "lesson.repairRound": "Ремонтный раунд",
    "lesson.helpRequests": "Запросы помощи",
    "homework.title": "Генерация домашнего задания",
    "analytics.title": "AI аналитика",
    "common.logout": "Выйти",
    "common.settings": "Настройки",
    "common.theme": "Тема",
    "common.language": "Язык",
    "common.back": "Назад"
  }
};

export function useI18n() {
  const appStore = useAppStore();
  const locale = computed(() => appStore.locale);

  function t(key: TranslationKey) {
    return translations[locale.value][key] ?? key;
  }

  return { locale, t };
}
