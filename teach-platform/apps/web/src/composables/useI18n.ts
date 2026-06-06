import { computed } from "vue";
import { useAppStore } from "@/stores/app";

type TranslationKey =
  | "app.name"
  | "nav.student"
  | "nav.students"
  | "nav.teacher"
  | "nav.courses"
  | "nav.lesson"
  | "nav.homework"
  | "nav.analytics"
  | "nav.aiGenerator"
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
  | "learning.finishPart"
  | "learning.partCompletedTitle"
  | "learning.partCompletedBody"
  | "learning.backToCourse"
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
  | "common.back"
  | "teacher.stats.students"
  | "teacher.stats.online"
  | "teacher.stats.help"
  | "teacher.stats.lessons"
  | "teacher.banner.unlock"
  | "teacher.banner.approve"
  | "teacher.banner.view"
  | "teacher.unlock.title"
  | "teacher.unlock.empty"
  | "teacher.unlock.approve"
  | "teacher.unlock.reject"
  | "teacher.unlock.requested"
  | "teacher.groups.new"
  | "teacher.groups.createTitle"
  | "teacher.groups.placeholderName"
  | "teacher.groups.labelName"
  | "teacher.groups.labelCourse"
  | "teacher.groups.labelStudents"
  | "teacher.groups.selectCourse"
  | "teacher.groups.noStudents"
  | "teacher.groups.topic"
  | "teacher.groups.lastLesson"
  | "teacher.groups.noData"
  | "teacher.groups.needHelp"
  | "teacher.groups.manage"
  | "teacher.groups.report"
  | "teacher.quick.title"
  | "teacher.quick.createCourse"
  | "teacher.quick.editContent"
  | "teacher.quick.aiGen"
  | "teacher.quick.homework"
  | "teacher.heatmap.good"
  | "teacher.heatmap.medium"
  | "teacher.heatmap.weak"
  | "teacher.modal.title"
  | "teacher.modal.name"
  | "teacher.modal.icon"
  | "teacher.modal.desc"
  | "teacher.modal.cancel"
  | "teacher.modal.create"
  | "teacher.notif.title"
  | "teacher.notif.empty"
  | "teacher.activity.empty"
  | "teacher.users.title"
  | "teacher.users.subtitle"
  | "teacher.users.pendingTitle"
  | "teacher.users.activeTitle"
  | "teacher.users.groupsTitle"
  | "teacher.users.approve"
  | "teacher.users.approvedMessage"
  | "teacher.users.pendingEmptyTitle"
  | "teacher.users.pendingEmptyBody"
  | "teacher.users.loading"
  | "teacher.users.noGroup"
  | "teacher.users.groupCount"
  | "teacher.users.openLesson"
  | "teacher.users.openCourse"
  | "teacher.users.registered"
  | "teacher.users.members"
  | "teacher.users.course"
  | "teacher.users.noGroups"
  | "teacher.users.editGroup"
  | "teacher.users.saveGroup"
  | "teacher.users.cancel"
  | "teacher.users.groupSaved"
  | "teacher.users.groupName"
  | "teacher.users.groupCourse"
  | "teacher.users.groupStudents"
  | "teacher.users.noCourse";

const translations: Record<"uk" | "ru", Record<TranslationKey, string>> = {
  uk: {
    "app.name": "SkillForge",
    "nav.student": "Учень",
    "nav.students": "Учні",
    "nav.teacher": "Вчитель",
    "nav.courses": "Курси",
    "nav.lesson": "Живий урок",
    "nav.homework": "ДЗ",
    "nav.analytics": "AI аналітика",
    "nav.aiGenerator": "AI генерація",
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
    "learning.finishPart": "Завершити частину",
    "learning.partCompletedTitle": "Частину завершено",
    "learning.partCompletedBody": "Прогрес збережено. Якщо всі кроки частини виконані, наступна частина курсу вже розблокована.",
    "learning.backToCourse": "До курсу",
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
    "common.back": "Назад",
    "teacher.stats.students": "учні",
    "teacher.stats.online": "онлайн зараз",
    "teacher.stats.help": "запити допомоги",
    "teacher.stats.lessons": "уроків цього тижня",
    "teacher.banner.unlock": "запит на розблокування",
    "teacher.banner.approve": "нових учні очікують підтвердження",
    "teacher.banner.view": "Переглянути",
    "teacher.unlock.title": "Запити на розблокування",
    "teacher.unlock.empty": "Немає запитів на розблокування.",
    "teacher.unlock.approve": "Розблокувати",
    "teacher.unlock.reject": "Відхилити",
    "teacher.unlock.requested": "просить доступ до",
    "teacher.groups.new": "Нова група",
    "teacher.groups.createTitle": "Створити нову групу",
    "teacher.groups.placeholderName": "Наприклад: Python — Група В",
    "teacher.groups.labelName": "Назва групи",
    "teacher.groups.labelCourse": "Навчальна програма (Курс)",
    "teacher.groups.labelStudents": "Учні групи",
    "teacher.groups.selectCourse": "Оберіть курс...",
    "teacher.groups.noStudents": "Немає доступних учнів",
    "teacher.groups.topic": "Поточна тема",
    "teacher.groups.lastLesson": "Останній урок",
    "teacher.groups.noData": "Немає даних",
    "teacher.groups.needHelp": "учні потребують допомоги",
    "teacher.groups.manage": "Керувати",
    "teacher.groups.report": "Звіт",
    "teacher.quick.title": "Швидкі дії",
    "teacher.quick.createCourse": "Створити курс",
    "teacher.quick.editContent": "Редагувати контент",
    "teacher.quick.aiGen": "AI Генерація",
    "teacher.quick.homework": "Домашня робота",
    "teacher.heatmap.good": "Добре",
    "teacher.heatmap.medium": "Середньо",
    "teacher.heatmap.weak": "Слабко",
    "teacher.modal.title": "Створити новий курс",
    "teacher.modal.name": "Назва курсу",
    "teacher.modal.icon": "Іконка (Emoji)",
    "teacher.modal.desc": "Опис курсу",
    "teacher.modal.cancel": "Скасувати",
    "teacher.modal.create": "Створити",
    "teacher.notif.title": "Сповіщення",
    "teacher.notif.empty": "Немає нових сповіщень",
    "teacher.activity.empty": "Поки що немає активності",
    "teacher.users.title": "Учні та групи",
    "teacher.users.subtitle": "Підтвердження реєстрацій, активні учні та склад груп",
    "teacher.users.pendingTitle": "Очікують підтвердження",
    "teacher.users.activeTitle": "Активні учні",
    "teacher.users.groupsTitle": "Групи",
    "teacher.users.approve": "Активувати",
    "teacher.users.approvedMessage": "Студент активований успішно.",
    "teacher.users.pendingEmptyTitle": "Нових реєстрацій немає",
    "teacher.users.pendingEmptyBody": "Коли учень зареєструється, його картка з'явиться тут.",
    "teacher.users.loading": "Завантаження учнів...",
    "teacher.users.noGroup": "Без групи",
    "teacher.users.groupCount": "груп",
    "teacher.users.openLesson": "Урок",
    "teacher.users.openCourse": "Курс",
    "teacher.users.registered": "Реєстрація",
    "teacher.users.members": "учнів",
    "teacher.users.course": "Курс",
    "teacher.users.noGroups": "Активних груп поки що немає.",
    "teacher.users.editGroup": "Редагувати",
    "teacher.users.saveGroup": "Зберегти групу",
    "teacher.users.cancel": "Скасувати",
    "teacher.users.groupSaved": "Групу оновлено.",
    "teacher.users.groupName": "Назва групи",
    "teacher.users.groupCourse": "Курс групи",
    "teacher.users.groupStudents": "Учні групи",
    "teacher.users.noCourse": "Без курсу"
  },
  ru: {
    "app.name": "SkillForge",
    "nav.student": "Ученик",
    "nav.students": "Ученики",
    "nav.teacher": "Учитель",
    "nav.courses": "Курсы",
    "nav.lesson": "Живой урок",
    "nav.homework": "ДЗ",
    "nav.analytics": "AI аналитика",
    "nav.aiGenerator": "AI генерация",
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
    "learning.finishPart": "Завершить часть",
    "learning.partCompletedTitle": "Часть завершена",
    "learning.partCompletedBody": "Прогресс сохранен. Если все шаги части выполнены, следующая часть курса уже разблокирована.",
    "learning.backToCourse": "К курсу",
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
    "common.back": "Назад",
    "teacher.stats.students": "ученики",
    "teacher.stats.online": "онлайн сейчас",
    "teacher.stats.help": "запросы помощи",
    "teacher.stats.lessons": "уроков на этой неделе",
    "teacher.banner.unlock": "запрос на разблокировку",
    "teacher.banner.approve": "новых учеников ожидают подтверждения",
    "teacher.banner.view": "Просмотреть",
    "teacher.unlock.title": "Запросы на разблокировку",
    "teacher.unlock.empty": "Нет запросов на разблокировку.",
    "teacher.unlock.approve": "Разблокировать",
    "teacher.unlock.reject": "Отклонить",
    "teacher.unlock.requested": "просит доступ к",
    "teacher.groups.new": "Новая группа",
    "teacher.groups.createTitle": "Создать новую группу",
    "teacher.groups.placeholderName": "Например: Python — Группа В",
    "teacher.groups.labelName": "Название группы",
    "teacher.groups.labelCourse": "Учебная программа (Курс)",
    "teacher.groups.labelStudents": "Ученики группы",
    "teacher.groups.selectCourse": "Выберите курс...",
    "teacher.groups.noStudents": "Нет доступных учеников",
    "teacher.groups.topic": "Текущая тема",
    "teacher.groups.lastLesson": "Последний урок",
    "teacher.groups.noData": "Нет данных",
    "teacher.groups.needHelp": "ученика нуждаются в помощи",
    "teacher.groups.manage": "Управлять",
    "teacher.groups.report": "Отчет",
    "teacher.quick.title": "Быстрые действия",
    "teacher.quick.createCourse": "Создать курс",
    "teacher.quick.editContent": "Редактировать контент",
    "teacher.quick.aiGen": "AI Генерация",
    "teacher.quick.homework": "Домашняя работа",
    "teacher.heatmap.good": "Хорошо",
    "teacher.heatmap.medium": "Средне",
    "teacher.heatmap.weak": "Слабо",
    "teacher.modal.title": "Создать новый курс",
    "teacher.modal.name": "Название курса",
    "teacher.modal.icon": "Иконка (Emoji)",
    "teacher.modal.desc": "Описание курса",
    "teacher.modal.cancel": "Отмена",
    "teacher.modal.create": "Создать",
    "teacher.notif.title": "Уведомления",
    "teacher.notif.empty": "Нет новых уведомлений",
    "teacher.activity.empty": "Пока нет активности",
    "teacher.users.title": "Ученики и группы",
    "teacher.users.subtitle": "Подтверждение регистраций, активные ученики и состав групп",
    "teacher.users.pendingTitle": "Ожидают подтверждения",
    "teacher.users.activeTitle": "Активные ученики",
    "teacher.users.groupsTitle": "Группы",
    "teacher.users.approve": "Активировать",
    "teacher.users.approvedMessage": "Студент активирован успешно.",
    "teacher.users.pendingEmptyTitle": "Новых регистраций нет",
    "teacher.users.pendingEmptyBody": "Когда ученик зарегистрируется, его карточка появится здесь.",
    "teacher.users.loading": "Загрузка учеников...",
    "teacher.users.noGroup": "Без группы",
    "teacher.users.groupCount": "групп",
    "teacher.users.openLesson": "Урок",
    "teacher.users.openCourse": "Курс",
    "teacher.users.registered": "Регистрация",
    "teacher.users.members": "учеников",
    "teacher.users.course": "Курс",
    "teacher.users.noGroups": "Активных групп пока нет.",
    "teacher.users.editGroup": "Редактировать",
    "teacher.users.saveGroup": "Сохранить группу",
    "teacher.users.cancel": "Отмена",
    "teacher.users.groupSaved": "Группа обновлена.",
    "teacher.users.groupName": "Название группы",
    "teacher.users.groupCourse": "Курс группы",
    "teacher.users.groupStudents": "Ученики группы",
    "teacher.users.noCourse": "Без курса"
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
