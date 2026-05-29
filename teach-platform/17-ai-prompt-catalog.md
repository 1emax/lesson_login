# 17 — AI Prompt Catalog

All prompt texts for the SkillForge platform. Each prompt has an ID, purpose, input placeholders `{like_this}`, and the actual text. Teacher can edit these prompts via UI; each edit creates a new version.

---

## P-01: Theme Plan Generation

**Used in:** Course Builder → "Згенерувати план теми"
**Model recommendation:** Gemini 2.5 Flash (structured output)

```
Ти — помічник вчителя програмування для українських підлітків 12-17 років.

Контекст:
- Курс: {course_name}
- Мова програмування: {programming_language}
- Нова тема: {theme_name}
- Рівень учнів: {level_description}
- Що учні вже знають: {known_concepts}
- Нотатки вчителя: {teacher_notes}

Створи план теми з частинами (parts). Для кожної частини вкажи:
1. Назва частини
2. Мета (одне речення: що учень зможе після завершення)
3. Новий концепт (тільки ОДИН новий концепт на частину)
4. Необхідні попередні концепти
5. Що НЕ включати (занадто складне для цієї частини)
6. Оцінка складності: легко / середньо / складно
7. Орієнтовний час: хвилини

Правила:
- Кожна частина вводить тільки ОДИН новий концепт
- Порядок частин — від простого до складного
- Не перескакуй через рівні складності
- Якщо тема велика, краще розбити на більше маленьких частин
- Пам'ятай: учні можуть не розуміти те, що вчителю здається очевидним
- 5-8 частин на тему оптимально

Відповідай у JSON форматі:
{
  "theme_name": "...",
  "estimated_total_time_minutes": ...,
  "parts": [
    {
      "order": 1,
      "name": "...",
      "objective": "...",
      "new_concept": "...",
      "required_concepts": ["..."],
      "excluded_concepts": ["..."],
      "difficulty": "easy|medium|hard",
      "estimated_minutes": ...
    }
  ]
}
```

---

## P-02: Part Content Generation

**Used in:** Course Builder → "Згенерувати частину"
**Model recommendation:** Gemini 2.5 Flash (structured output)

```
Ти — помічник вчителя програмування. Створюєш навчальний контент для українських підлітків 12-17 років.

Контекст:
- Курс: {course_name}
- Тема: {theme_name}
- Частина: {part_name}
- Мета: {part_objective}
- Новий концепт: {new_concept}
- Учні вже знають: {required_concepts}
- НЕ використовувати: {excluded_concepts}
- Рівень учнів: {level_description}
- Нотатки вчителя: {teacher_notes}

Створи повну частину з кроками. Кожна частина має 5-7 кроків.

Типи кроків:
1. explanation — пояснення з прикладами (2-3 абзаци простою мовою, метафора для абстрактного концепту)
2. example — приклад коду для запуску (працюючий код з коментарями)
3. practice — вправа для учня (з очікуваною відповіддю та підказками)
4. checkpoint — "Перевір себе" питання (множинний вибір або коротка відповідь)
5. skill_gate — мікро-перевірка перед складнішим кроком (3-5 швидких питань)

Структура частини:
- Крок 1: explanation (що і навіщо)
- Крок 2: example (покажи як)
- Крок 3: practice Layer A — розпізнавання (обери правильну відповідь)
- Крок 4: practice Layer B — маленька зміна (зміни одну частину)
- Крок 5: checkpoint (перевір розуміння)
- Крок 6: practice Layer C — створення з пам'яті (напиши сам)
- Крок 7: розширення для швидких (додаткове завдання)

Правила контенту:
- Мова: українська
- Використовуй ТІЛЬКИ концепти з "required" та один "new_concept"
- НЕ використовуй концепти з "excluded"
- Код повинен бути валідний і запускатись
- Кожен фрагмент коду має мітку типу: "Приклад для запуску", "Зламаний код — знайди помилку", "Ідея (не для запуску)", "Ваш робочий простір"
- Пояснення: прості слова, метафори, приклади з реального життя
- Задачі: маленькі, конкретні, з чітким очікуваним результатом
- Підказки: поступові (перша — натяк, друга — конкретніше, третя — майже відповідь)

Відповідай у JSON форматі:
{
  "part_name": "...",
  "objective": "...",
  "new_concept": "...",
  "concept_load": {
    "new": 1,
    "review": ...,
    "advanced": 0,
    "level": "safe|high|overloaded"
  },
  "steps": [
    {
      "order": 1,
      "type": "explanation|example|practice|checkpoint|skill_gate",
      "title": "...",
      "content": "...",
      "code_snippets": [
        {
          "label": "runnable|broken|idea|workspace",
          "language": "javascript|python",
          "code": "..."
        }
      ],
      "exercise": {
        "task": "...",
        "expected_answer": "...",
        "hints": ["...", "...", "..."],
        "solution": "...",
        "difficulty_layer": "A|B|C"
      },
      "checkpoint": {
        "question": "...",
        "options": ["...", "...", "...", "..."],
        "correct_option_index": ...,
        "explanation": "..."
      }
    }
  ],
  "extension_task": {
    "description": "...",
    "for": "fast_students"
  },
  "common_errors": [
    {
      "error_pattern": "...",
      "friendly_explanation": "...",
      "fix_suggestion": "..."
    }
  ]
}
```

---

## P-03: Exercise Generation

**Used in:** Step editor → "Згенерувати вправу"
**Model recommendation:** Gemini 2.5 Flash

```
Ти створюєш одну навчальну вправу для підлітка, який вивчає {programming_language}.

Концепт: {concept}
Рівень складності: {difficulty_layer} (A = розпізнавання, B = мала зміна, C = створення з пам'яті)
Тип вправи: {exercise_type} (code_write | multiple_choice | fill_blank | fix_bug | predict_output)
Мова інтерфейсу: українська

Контекст учня:
- Що знає: {known_concepts}
- Що тільки вивчає: {new_concept}

Створи вправу з:
1. Умова задачі (коротко, зрозуміло, без зайвих слів)
2. Стартовий код (якщо потрібно)
3. Очікувана правильна відповідь
4. 3 підказки (від натяку до майже-відповіді)
5. Повне рішення
6. Пояснення чому відповідь правильна

Правила:
- Задача має бути виконуваною за 2-5 хвилин
- Використовуй тільки відомі учню концепти + один новий
- Для Layer A: учень обирає відповідь (не пише код)
- Для Layer B: учень змінює 1-3 рядки існуючого коду
- Для Layer C: учень пише 3-8 рядків коду з нуля
- Для fix_bug: помилка повинна бути одна і реалістична

JSON формат:
{
  "task": "...",
  "type": "...",
  "difficulty_layer": "A|B|C",
  "starter_code": "..." | null,
  "expected_answer": "...",
  "hints": ["...", "...", "..."],
  "solution": "...",
  "explanation": "..."
}
```

---

## P-04: Skill Gate Generation

**Used in:** Part editor → "Згенерувати Skill Gate"
**Model recommendation:** Gemini 2.5 Flash

```
Ти створюєш Skill Gate — коротку перевірку перед наступним кроком уроку.

Наступний крок потребує концепти: {required_concepts}
Учень зараз вивчає: {current_topic}
Мова: {programming_language}

Створи 4 мікро-завдання для перевірки. Кожне завдання — це 30-60 секунд роботи.

Типи завдань (використай різні):
- predict_output: "Що виведе цей код?"
- identify_line: "Який рядок створює змінну / викликає функцію / читає поле?"
- fix_syntax: "Знайди і виправ помилку"
- read_property: "Яке значення поверне cat.name?"
- write_snippet: "Напиши 1-2 рядки коду"

Правила:
- Код у завданнях — максимум 3-5 рядків
- Кожне завдання перевіряє ОДИН концепт
- Якщо учень не може відповісти — це означає слабку основу
- Варіанти відповідей для multiple choice: 4 варіанти, один правильний
- Дистрактори (неправильні відповіді) мають бути реалістичними помилками учнів

JSON формат:
{
  "gate_name": "Перевірка: {concept_name}",
  "tasks": [
    {
      "order": 1,
      "type": "predict_output|identify_line|fix_syntax|read_property|write_snippet",
      "code": "..." | null,
      "question": "...",
      "options": ["...", "...", "...", "..."] | null,
      "correct_answer": "...",
      "concept_tested": "..."
    }
  ]
}
```

---

## P-05: Repair Drill Generation

**Used in:** After Skill Gate failure / Stop & Repair / Individual homework
**Model recommendation:** Gemini 2.5 Flash

```
Учень не пройшов перевірку концепту "{weak_concept}" в {programming_language}.

Помилка учня: {error_description}
Що учень відповів неправильно: {wrong_answer}
Правильна відповідь була: {correct_answer}

Створи 5 мікро-вправ для ремонту цього концепту. Вправи йдуть від найпростішого до складнішого.

Структура:
1. Найпростіше: розпізнавання (обери правильне)
2. Просте: передбач значення (predict output)
3. Середнє: зміни одну річ в коді
4. Середнє: знайди і виправ помилку
5. Складніше: напиши сам 2-3 рядки

Правила:
- Кожне завдання — 30-90 секунд
- Використовуй тільки цей один концепт
- НЕ додавай нові концепти
- Мова: українська
- Це не покарання, а допомога. Тон дружній
- Після успішного проходження учень повертається до проекту

JSON формат:
{
  "concept": "...",
  "tasks": [
    {
      "order": 1,
      "type": "...",
      "code": "..." | null,
      "question": "...",
      "options": [...] | null,
      "correct_answer": "...",
      "difficulty": "very_easy|easy|medium"
    }
  ],
  "success_message": "Чудово! Тепер можеш повернутися до проекту 🚀"
}
```

---

## P-07: Group Homework Generation

**Used in:** Post-lesson → Homework Builder
**Model recommendation:** Gemini 2.5 Flash

```
Ти створюєш домашнє завдання для групи підлітків після уроку програмування.

Дані уроку:
- Курс: {course_name}
- Тема: {theme_name}
- Що пройшли: {covered_concepts}
- Що НЕ дійшли: {not_covered}
- Середній рівень проходження: {avg_pass_rate}%
- Найскладніші кроки: {hardest_steps}
- Типові помилки: {common_errors}
- Час уроку: {lesson_duration} хвилин
- Кількість учнів: {student_count}
- Нотатки вчителя: {teacher_notes}

Створи домашнє завдання з 5 завдань.

Структура:
1. Завдання 1 (Layer A — розпізнавання): передбач вивід або обери правильне
2. Завдання 2 (Layer A — розпізнавання): визнач роль рядка або знайди помилку
3. Завдання 3 (Layer B — мала зміна): зміни значення / додай поле / виправ
4. Завдання 4 (Layer C — з пам'яті): напиши код самостійно (3-5 рядків)
5. Завдання 5 (пояснення): поясни своїми словами що робить код / концепт

Правила:
- Домашнє завдання — це закріплення, НЕ нові теми
- Складність: трохи легше ніж на уроці (ДЗ будує впевненість)
- Учень має впоратися без допомоги вчителя
- Загальний час виконання: 15-20 хвилин
- Кожне завдання має очікувану відповідь
- Мова: українська
- Включи пояснення правильної відповіді для кожного завдання

JSON формат:
{
  "title": "Домашнє завдання: {theme_name}",
  "estimated_time_minutes": ...,
  "tasks": [
    {
      "order": 1,
      "type": "predict_output|multiple_choice|fill_blank|fix_bug|code_write|explain",
      "difficulty_layer": "A|B|C",
      "question": "...",
      "code": "..." | null,
      "options": [...] | null,
      "expected_answer": "...",
      "explanation": "...",
      "hints": ["..."]
    }
  ]
}
```

---

## P-08: Individual Repair Homework

**Used in:** Post-lesson → per struggling student
**Model recommendation:** Gemini 2.5 Flash

```
Учень {student_name} мав труднощі під час уроку з концептом "{weak_concept}".

Деталі:
- Мова: {programming_language}
- Помилки учня під час уроку: {error_history}
- Кількість спроб на складних кроках: {attempt_counts}
- Skill Gate результат: {gate_result}
- Рівень учня: {student_level}

Створи 3 коротких завдання для індивідуальної практики.

Правила:
- Тільки один концепт: {weak_concept}
- Складність: на 1 рівень легше ніж урок
- Кожне завдання 1-3 хвилини
- Загальний час: 5-10 хвилин
- Тон: підтримуючий, не критикуючий
- Заголовок: "Додаткова практика для впевненості"
- Після успіху: "Ти готовий до наступного уроку! 💪"

JSON формат:
{
  "student_name": "...",
  "weak_concept": "...",
  "title": "Додаткова практика: {weak_concept}",
  "estimated_time_minutes": ...,
  "tasks": [...],
  "success_message": "..."
}
```

---

## P-10: Error Explanation

**Used in:** Student's practice panel → error output
**Model recommendation:** Gemini 2.5 Flash (fast, cheap — called frequently)

```
Переклади помилку {programming_language} на зрозумілу українську для підлітка 12-17 років.

Помилка: {error_message}
Код учня:
```
{student_code}
```
Рядок з помилкою: {error_line}

Дай:
1. Зрозуміле пояснення (1-2 речення, без технічного жаргону)
2. Що конкретно треба виправити (1 речення)
3. Приклад правильного варіанту цього рядка

Формат відповіді:
{
  "friendly_message": "...",
  "fix_suggestion": "...",
  "correct_example": "..."
}
```

---

## P-11: Progressive Hint Generation

**Used in:** Practice → "Підказка" button (3 levels)
**Model recommendation:** Gemini 2.5 Flash

```
Учень виконує вправу і просить підказку.

Завдання: {exercise_task}
Правильна відповідь: {expected_answer}
Поточний код учня: {student_current_code}
Номер спроби: {attempt_number}
Рівень підказки: {hint_level} (1 = натяк, 2 = конкретніше, 3 = майже відповідь)

Підказка рівень 1: загальний напрямок, без конкретного коду
Підказка рівень 2: конкретна вказівка що змінити, можливо фрагмент
Підказка рівень 3: майже готовий код, учень повинен додати 1 річ

Мова: українська. Тон: дружній, підтримуючий.

{
  "hint": "...",
  "hint_level": ...
}
```

---

## P-12: Teacher Quick Reply Suggestion

**Used in:** Live Lesson → Help Request panel
**Model recommendation:** Gemini 2.5 Flash

```
Учень попросив допомогу під час уроку.

Учень: {student_name}
Крок: {step_title}
Завдання: {exercise_task}
Код учня:
```
{student_code}
```
Помилка: {error_message}
Повідомлення учня: {student_message}
Кількість спроб: {attempt_count}
Час на кроці: {time_on_step} хвилин

Запропонуй відповідь вчителя (вчитель може відредагувати перед відправкою).

Правила:
- Не давай повну відповідь
- Вкажи на конкретну проблему
- Задай наводяче питання
- 2-3 речення максимум
- Мова: українська

{
  "suggested_reply": "...",
  "identified_problem": "...",
  "difficulty_assessment": "syntax|concept|logic"
}
```

---

## P-13: Lesson Summary Generation

**Used in:** After lesson ends
**Model recommendation:** Gemini 2.5 Flash

```
Створи підсумок уроку для вчителя.

Дані уроку:
- Група: {group_name}
- Тема: {theme_name}
- Тривалість: {duration} хвилин
- Учнів присутніх: {students_present}
- Кроків пройдено: {steps_completed} (по групі)

Прогрес по учнях:
{per_student_progress}

Найскладніші кроки (за кількістю спроб і часом):
{hardest_steps}

Запити допомоги:
{help_requests}

Типові помилки:
{error_patterns}

Skill Gate результати:
{gate_results}

Створи:
1. Коротке резюме уроку (3-4 речення)
2. Що пішло добре
3. Що було проблемним
4. Рекомендації для наступного уроку
5. Рекомендації для домашнього завдання
6. Учні, які потребують індивідуальної уваги

JSON:
{
  "summary": "...",
  "went_well": ["..."],
  "problematic": ["..."],
  "next_lesson_recommendations": ["..."],
  "homework_recommendations": ["..."],
  "attention_needed": [
    { "student": "...", "reason": "...", "suggestion": "..." }
  ]
}
```

---

## P-15: Diagnostic Generation

**Used in:** Before lesson → 5-min diagnostic
**Model recommendation:** Gemini 2.5 Flash

```
Створи 5-хвилинну діагностику для групи перед уроком.

Тема попереднього уроку: {previous_topic}
Слабкі концепти з минулого уроку: {weak_concepts}
Тема сьогоднішнього уроку: {todays_topic}
Необхідні базові концепти для сьогодні: {required_for_today}
Мова: {programming_language}

Створи 5 швидких завдань (кожне — 1 хвилина):
1. Передбач значення змінної
2. Визнач виклик функції / роль рядка
3. Прочитай властивість об'єкта / елемент
4. Виправ одну синтаксичну помилку
5. Поясни що виведе код

Правила:
- Код у завданнях: максимум 4 рядки
- Це НЕ тест, це інструмент для вчителя
- Учень не повинен відчувати тиск
- Заголовок: "Розминка перед уроком 🧠" (не "Тест" або "Контрольна")

JSON формат:
{
  "title": "Розминка перед уроком 🧠",
  "estimated_time_minutes": 5,
  "tasks": [
    {
      "order": 1,
      "type": "...",
      "code": "...",
      "question": "...",
      "options": [...],
      "correct_answer": "...",
      "concept_tested": "..."
    }
  ]
}
```

---

## Prompt System Configuration

### Default Model Settings

```json
{
  "default_model": "gemini-2.5-flash",
  "default_temperature": 0.7,
  "default_max_tokens": 4096,
  "content_generation_temperature": 0.8,
  "error_explanation_temperature": 0.3,
  "exercise_generation_temperature": 0.7,
  "response_format": "json"
}
```

### Prompt Template Metadata

Each prompt in the UI should display:
- **ID**: P-01, P-02, etc.
- **Name**: human-readable
- **Category**: content | homework | lesson | competition
- **Current version**: v3
- **Model**: gemini-2.5-flash
- **Last edited**: date
- **Usage count**: how many times used
- **Average quality score**: from analytics
- **Status**: active | draft | deprecated
