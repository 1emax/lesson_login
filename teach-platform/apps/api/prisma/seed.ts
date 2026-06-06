import 'dotenv/config';
import { PrismaClient, Role, ProgressStatus, UserStatus, StepType } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding database with high-fidelity mockup data...');

  // Reset dev data so the app shows the same clean state as the design pages.
  await prisma.generationLog.deleteMany();
  await prisma.generationSet.deleteMany();
  await prisma.promptVersion.deleteMany();
  await prisma.promptTemplate.deleteMany();
  await prisma.homeworkSubmission.deleteMany();
  await prisma.homework.deleteMany();
  await prisma.unlockRequest.deleteMany();
  await prisma.helpRequest.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.lessonPresence.deleteMany();
  await prisma.lessonSession.deleteMany();
  await prisma.stepProgress.deleteMany();
  await prisma.partProgress.deleteMany();
  await prisma.groupMember.deleteMany();
  await prisma.step.deleteMany();
  await prisma.coursePart.deleteMany();
  await prisma.theme.deleteMany();
  await prisma.group.deleteMany();
  await prisma.course.deleteMany();
  await prisma.user.deleteMany({ where: { role: Role.STUDENT } });

  // 1. Teacher from .env or defaults
  const teacherEmail = process.env.TEACHER_EMAIL || 'lemaxe@gmail.com';
  const teacherPassHash = process.env.TEACHER_PASSWORD_HASH || await bcrypt.hash('LEmax56', 10);
  
  const teacher = await prisma.user.upsert({
    where: { email: teacherEmail },
    update: {
      name: 'Інна',
      avatarInitials: 'ІВ',
      role: Role.TEACHER,
      passwordHash: teacherPassHash,
      approved: true,
      status: UserStatus.ACTIVE,
    },
    create: {
      id: 'teacher-1',
      email: teacherEmail,
      name: 'Інна',
      role: Role.TEACHER,
      avatarInitials: 'ІВ',
      passwordHash: teacherPassHash,
      approved: true,
      status: UserStatus.ACTIVE,
    },
  });

  console.log(`Teacher seeded: ${teacher.name} (${teacher.email})`);

  // 2. Active Students
  const defaultPassHash = await bcrypt.hash('password123', 10);
  const studentsData = [
    { id: 'student-masha', email: 'masha@skillforge.com', name: 'Маша К.', initials: 'МК' },
    { id: 'student-petro', email: 'petro@skillforge.com', name: 'Петро', initials: 'ПК' },
    { id: 'student-olya', email: 'olya@skillforge.com', name: 'Оля', initials: 'ОС' },
    { id: 'student-dima', email: 'dima@skillforge.com', name: 'Діма', initials: 'ДМ' },
    { id: 'student-oleg', email: 'oleg@skillforge.com', name: 'Олег', initials: 'ОВ' },
    { id: 'student-sashko', email: 'sashko@skillforge.com', name: 'Сашко', initials: 'СЛ' },
    { id: 'student-anya', email: 'anya@skillforge.com', name: 'Аня', initials: 'АБ' },
    { id: 'student-nastya', email: 'nastya@skillforge.com', name: 'Настя', initials: 'НВ' },
  ];

  const students = await Promise.all(studentsData.map(s => 
    prisma.user.upsert({
      where: { email: s.email },
      update: { passwordHash: defaultPassHash, approved: true, status: UserStatus.ACTIVE },
      create: {
        id: s.id,
        email: s.email,
        name: s.name,
        role: Role.STUDENT,
        avatarInitials: s.initials,
        passwordHash: defaultPassHash,
        approved: true,
        status: UserStatus.ACTIVE,
      },
    })
  ));

  // 3. Pending/Unapproved Students (For Banner)
  const pendingStudentsData = [
    { id: 'student-waiting1', email: 'ivan@gmail.com', name: 'Іван Б.', initials: 'ІБ' },
    { id: 'student-waiting2', email: 'marina@gmail.com', name: 'Марина К.', initials: 'МК' },
  ];

  await Promise.all(pendingStudentsData.map(s =>
    prisma.user.upsert({
      where: { email: s.email },
      update: { approved: false, status: UserStatus.PENDING },
      create: {
        id: s.id,
        email: s.email,
        name: s.name,
        role: Role.STUDENT,
        avatarInitials: s.initials,
        passwordHash: defaultPassHash,
        approved: false,
        status: UserStatus.PENDING,
      }
    })
  ));

  console.log('Students seeded.');

  // 4. High-Fidelity Groups
  const groupA = await prisma.group.upsert({
    where: { id: 'g_python_a' },
    update: {},
    create: { id: 'g_python_a', name: '🐍 Python — Група А' }
  });
  
  const groupB = await prisma.group.upsert({
    where: { id: 'g_web_b' },
    update: {},
    create: { id: 'g_web_b', name: '🌐 Web Front-end — Група Б' }
  });

  const groupPetro = await prisma.group.upsert({
    where: { id: 'g_python_petro' },
    update: {},
    create: { id: 'g_python_petro', name: '🐍 Python — Індивідуальний (Петро)' }
  });

  // Assign members to Group A (8 students)
  for (const s of students) {
    await prisma.groupMember.upsert({
      where: { groupId_userId: { groupId: groupA.id, userId: s.id } },
      update: {},
      create: { groupId: groupA.id, userId: s.id }
    });
  }

  // Assign members to Group B (6 students)
  const groupBMembers = ['student-olya', 'student-dima', 'student-oleg', 'student-sashko', 'student-anya', 'student-nastya'];
  for (const sId of groupBMembers) {
    await prisma.groupMember.upsert({
      where: { groupId_userId: { groupId: groupB.id, userId: sId } },
      update: {},
      create: { groupId: groupB.id, userId: sId }
    });
  }

  // Assign Petro to Individual Group
  await prisma.groupMember.upsert({
    where: { groupId_userId: { groupId: groupPetro.id, userId: 'student-petro' } },
    update: {},
    create: { groupId: groupPetro.id, userId: 'student-petro' }
  });

  console.log('Groups set up.');

  // 5. Courses & Themes
  const coursePython = await prisma.course.upsert({
    where: { id: 'c_python' },
    update: {},
    create: { id: 'c_python', title: 'Python', icon: '🐍', description: 'Курс програмування Python' }
  });

  const courseWeb = await prisma.course.upsert({
    where: { id: 'c_web' },
    update: {},
    create: { id: 'c_web', title: 'Web Front-end', icon: '🌐', description: 'Курс Web розробки' }
  });

  await prisma.group.update({ where: { id: groupA.id }, data: { courseId: coursePython.id } });
  await prisma.group.update({ where: { id: groupB.id }, data: { courseId: courseWeb.id } });
  await prisma.group.update({ where: { id: groupPetro.id }, data: { courseId: coursePython.id } });

  const themes = [
    { id: 't_python_1', title: 'Змінні', order: 1 },
    { id: 't_python_2', title: 'Функції', order: 2 },
    { id: 't_python_3', title: "Об'єкти", order: 3 },
    { id: 't_python_4', title: 'DOM', order: 4 },
    { id: 't_python_5', title: 'Цикли', order: 5 },
  ];

  for (const t of themes) {
    await prisma.theme.upsert({
      where: { id: t.id },
      update: {},
      create: { id: t.id, title: t.title, order: t.order, courseId: coursePython.id }
    });
  }

  const webThemes = [
    { id: 't_web_1', title: 'HTML + CSS база', order: 1 },
    { id: 't_web_2', title: 'JavaScript основи', order: 2 },
    { id: 't_web_3', title: "Об'єкти в JavaScript", order: 3 },
    { id: 't_web_4', title: 'DOM та події', order: 4 },
  ];

  for (const t of webThemes) {
    await prisma.theme.upsert({
      where: { id: t.id },
      update: { title: t.title, order: t.order, courseId: courseWeb.id },
      create: { id: t.id, title: t.title, order: t.order, courseId: courseWeb.id }
    });
  }

  // Parts (1 per theme to align directly to heatmap rows)
  const parts = [
    { id: 'p_python_variables', title: 'Створення змінних', themeId: 't_python_1', order: 1 },
    { id: 'p_python_functions', title: 'Оголошення функцій', themeId: 't_python_2', order: 2 },
    { id: 'p_python_objects', title: "Створення об'єктів", themeId: 't_python_3', order: 3 },
    { id: 'p_python_dom', title: 'Взаємодія з DOM', themeId: 't_python_4', order: 4 },
    { id: 'p_python_loops', title: 'Цикли while та for', themeId: 't_python_5', order: 5 },
  ];

  for (const p of parts) {
    await prisma.coursePart.upsert({
      where: { id: p.id },
      update: {},
      create: { id: p.id, title: p.title, order: p.order, stepsCount: 5, themeId: p.themeId }
    });
  }

  const webParts = [
    { id: 'p_web_html_css', title: 'Картка профілю', themeId: 't_web_1', order: 1 },
    { id: 'p_web_js_variables', title: 'Змінні для сторінки', themeId: 't_web_2', order: 1 },
    { id: 'p_web_js_objects', title: "Об'єкт користувача", themeId: 't_web_3', order: 1 },
    { id: 'p_web_dom_events', title: 'Кнопка показу профілю', themeId: 't_web_4', order: 1 },
  ];

  for (const p of webParts) {
    await prisma.coursePart.upsert({
      where: { id: p.id },
      update: { title: p.title, order: p.order, stepsCount: 4, themeId: p.themeId },
      create: { id: p.id, title: p.title, order: p.order, stepsCount: 4, themeId: p.themeId }
    });
  }

  // Seed Steps
  await prisma.step.upsert({
    where: { id: 's_var_1' },
    update: {},
    create: { id: 's_var_1', partId: 'p_python_variables', order: 1, type: StepType.EXPLANATION, contentJson: '{}', published: true }
  });

  await prisma.step.upsert({
    where: { id: 's_web_obj_1' },
    update: {
      contentJson: JSON.stringify({
        text: "Подивись на об'єкт user. У JavaScript об'єкт зберігає кілька пов'язаних значень під іменами полів.",
        code: "const user = {\n  name: \"Маша\",\n  age: 14,\n  city: \"Київ\"\n};\nconsole.log(user.name);"
      })
    },
    create: {
      id: 's_web_obj_1',
      partId: 'p_web_js_objects',
      order: 1,
      type: StepType.EXPLANATION,
      contentJson: JSON.stringify({
        text: "Подивись на об'єкт user. У JavaScript об'єкт зберігає кілька пов'язаних значень під іменами полів.",
        code: "const user = {\n  name: \"Маша\",\n  age: 14,\n  city: \"Київ\"\n};\nconsole.log(user.name);"
      }),
      published: true
    }
  });

  await prisma.step.upsert({
    where: { id: 's_web_obj_2' },
    update: {
      partId: 'p_web_js_objects',
      order: 2,
      type: StepType.CHECKPOINT,
      contentJson: JSON.stringify({
        question: 'Що виведе console.log(user.city)?',
        options: ['user', 'city', 'Київ', 'помилка'],
        answer: 'Київ'
      }),
      exerciseJson: null,
      published: true
    },
    create: {
      id: 's_web_obj_2',
      partId: 'p_web_js_objects',
      order: 2,
      type: StepType.CHECKPOINT,
      contentJson: JSON.stringify({
        question: 'Що виведе console.log(user.city)?',
        options: ['user', 'city', 'Київ', 'помилка'],
        answer: 'Київ'
      }),
      published: true
    }
  });

  await prisma.step.upsert({
    where: { id: 's_web_obj_3' },
    update: {
      partId: 'p_web_js_objects',
      order: 3,
      type: StepType.PRACTICE,
      contentJson: JSON.stringify({
        text: "Заповни об'єкт user і запусти код. Не додавай нову тему — тільки три поля."
      }),
      exerciseJson: JSON.stringify({
        language: 'javascript',
        starterCode: "const user = {\n  name: \"\",\n  age: 0,\n  city: \"\"\n};\nconsole.log(user.name);",
        assertions: [
          { type: 'includes', value: 'name', message: 'Додай поле name' },
          { type: 'includes', value: 'age', message: 'Додай поле age' },
          { type: 'includes', value: 'city', message: 'Додай поле city' },
          { type: 'includes', value: 'console.log', message: 'Запусти перевірку через console.log' }
        ]
      }),
      published: true
    },
    create: {
      id: 's_web_obj_3',
      partId: 'p_web_js_objects',
      order: 3,
      type: StepType.PRACTICE,
      contentJson: JSON.stringify({
        text: "Заповни об'єкт user і запусти код. Не додавай нову тему — тільки три поля."
      }),
      exerciseJson: JSON.stringify({
        language: 'javascript',
        starterCode: "const user = {\n  name: \"\",\n  age: 0,\n  city: \"\"\n};\nconsole.log(user.name);",
        assertions: [
          { type: 'includes', value: 'name', message: 'Додай поле name' },
          { type: 'includes', value: 'age', message: 'Додай поле age' },
          { type: 'includes', value: 'city', message: 'Додай поле city' },
          { type: 'includes', value: 'console.log', message: 'Запусти перевірку через console.log' }
        ]
      }),
      published: true
    }
  });

  await prisma.step.upsert({
    where: { id: 's_web_obj_4' },
    update: {
      partId: 'p_web_js_objects',
      order: 4,
      type: StepType.SKILL_GATE,
      contentJson: JSON.stringify({
        text: "Міні-перевірка: створи об'єкт product з полями title, price, inStock і виведи title."
      }),
      exerciseJson: JSON.stringify({
        language: 'javascript',
        starterCode: "// Створи об'єкт product\n\nconst product = {\n  \n};\nconsole.log(product.title);",
        assertions: [
          { type: 'includes', value: 'product', message: "Об'єкт product має бути створений" },
          { type: 'includes', value: 'title', message: 'Додай поле title' },
          { type: 'includes', value: 'price', message: 'Додай поле price' },
          { type: 'includes', value: 'inStock', message: 'Додай поле inStock' }
        ]
      }),
      published: true
    },
    create: {
      id: 's_web_obj_4',
      partId: 'p_web_js_objects',
      order: 4,
      type: StepType.SKILL_GATE,
      contentJson: JSON.stringify({
        text: "Міні-перевірка: створи об'єкт product з полями title, price, inStock і виведи title."
      }),
      exerciseJson: JSON.stringify({
        language: 'javascript',
        starterCode: "// Створи об'єкт product\n\nconst product = {\n  \n};\nconsole.log(product.title);",
        assertions: [
          { type: 'includes', value: 'product', message: "Об'єкт product має бути створений" },
          { type: 'includes', value: 'title', message: 'Додай поле title' },
          { type: 'includes', value: 'price', message: 'Додай поле price' },
          { type: 'includes', value: 'inStock', message: 'Додай поле inStock' }
        ]
      }),
      published: true
    }
  });
  await prisma.step.upsert({
    where: { id: 's_fun_1' },
    update: {},
    create: { id: 's_fun_1', partId: 'p_python_functions', order: 1, type: StepType.EXPLANATION, contentJson: '{}', published: true }
  });
  await prisma.step.upsert({
    where: { id: 's_obj_1' },
    update: {
      contentJson: JSON.stringify({
        text: "У Python для кількох пов'язаних значень часто використовують словник. Словник має ключі та значення: ім'я, вік, колір.",
        code: "cat = {\n  \"name\": \"Барсік\",\n  \"age\": 3,\n  \"color\": \"рудий\"\n}\nprint(cat[\"name\"])"
      })
    },
    create: { 
      id: 's_obj_1', 
      partId: 'p_python_objects', 
      order: 1, 
      type: StepType.EXPLANATION, 
      contentJson: JSON.stringify({
        text: "У Python для кількох пов'язаних значень часто використовують словник. Словник має ключі та значення: ім'я, вік, колір.",
        code: "cat = {\n  \"name\": \"Барсік\",\n  \"age\": 3,\n  \"color\": \"рудий\"\n}\nprint(cat[\"name\"])"
      }), 
      published: true 
    }
  });

  await prisma.step.upsert({
    where: { id: 's_obj_2' },
    update: {
      contentJson: JSON.stringify({
        text: "Зміни ключ, який читаємо зі словника. Якщо хочемо колір, пишемо cat[\"color\"].",
        code: "cat = {\n  \"name\": \"Барсік\",\n  \"age\": 3,\n  \"color\": \"рудий\"\n}\nprint(cat[\"color\"])"
      })
    },
    create: { 
      id: 's_obj_2', 
      partId: 'p_python_objects', 
      order: 2, 
      type: StepType.EXAMPLE, 
      contentJson: JSON.stringify({
        text: "Зміни ключ, який читаємо зі словника. Якщо хочемо колір, пишемо cat[\"color\"].",
        code: "cat = {\n  \"name\": \"Барсік\",\n  \"age\": 3,\n  \"color\": \"рудий\"\n}\nprint(cat[\"color\"])"
      }), 
      published: true 
    }
  });

  await prisma.step.upsert({
    where: { id: 's_obj_3' },
    update: {
      contentJson: JSON.stringify({
        question: "Що виведе print(cat[\"color\"]) для словника cat?",
        options: ["cat", "color", "рудий", "помилка"],
        answer: "рудий"
      })
    },
    create: { 
      id: 's_obj_3', 
      partId: 'p_python_objects', 
      order: 3, 
      type: StepType.CHECKPOINT, 
      contentJson: JSON.stringify({
        question: "Що виведе print(cat[\"color\"]) для словника cat?",
        options: ["cat", "color", "рудий", "помилка"],
        answer: "рудий"
      }), 
      published: true 
    }
  });

  await prisma.step.upsert({
    where: { id: 's_obj_4' },
    update: {
      contentJson: JSON.stringify({
        text: "Створи словник dog з ключами name, age, breed. Потім виведи ім'я через dog[\"name\"]."
      }),
      exerciseJson: JSON.stringify({
        language: 'python',
        starterCode: "# Створи словник dog з ключами:\n# name, age, breed\n\ndog = {\n  \n}\nprint(dog[\"name\"])",
        assertions: [
          { type: 'includes', value: 'dog', message: "Словник dog має бути визначений" },
          { type: 'includes', value: 'name', message: "Словник dog має мати ключ name" },
          { type: 'includes', value: 'age', message: "Словник dog має мати ключ age" },
          { type: 'includes', value: 'breed', message: "Словник dog має мати ключ breed" },
          { type: 'includes', value: 'print', message: "Виведи одне значення через print" }
        ]
      })
    },
    create: { 
      id: 's_obj_4', 
      partId: 'p_python_objects', 
      order: 4, 
      type: StepType.PRACTICE, 
      contentJson: JSON.stringify({
        text: "Створи словник dog з ключами name, age, breed. Потім виведи ім'я через dog[\"name\"]."
      }),
      exerciseJson: JSON.stringify({
        language: 'python',
        starterCode: "# Створи словник dog з ключами:\n# name, age, breed\n\ndog = {\n  \n}\nprint(dog[\"name\"])",
        assertions: [
          { type: 'includes', value: 'dog', message: "Словник dog має бути визначений" },
          { type: 'includes', value: 'name', message: "Словник dog має мати ключ name" },
          { type: 'includes', value: 'age', message: "Словник dog має мати ключ age" },
          { type: 'includes', value: 'breed', message: "Словник dog має мати ключ breed" },
          { type: 'includes', value: 'print', message: "Виведи одне значення через print" }
        ]
      }),
      published: true 
    }
  });

  await prisma.step.upsert({
    where: { id: 's_obj_5' },
    update: {
      partId: 'p_python_objects',
      order: 5,
      type: StepType.SKILL_GATE,
      contentJson: JSON.stringify({
        text: "Фінальна перевірка: створи словник student з ключами name, age, city і виведи city."
      }),
      exerciseJson: JSON.stringify({
        language: 'python',
        starterCode: "# Створи словник student\n\nstudent = {\n  \n}\nprint(student[\"city\"])",
        assertions: [
          { type: 'includes', value: 'student', message: "Словник student має бути створений" },
          { type: 'includes', value: 'name', message: "Додай ключ name" },
          { type: 'includes', value: 'age', message: "Додай ключ age" },
          { type: 'includes', value: 'city', message: "Додай ключ city" },
          { type: 'includes', value: 'print', message: "Виведи city через print" }
        ]
      }),
      published: true
    },
    create: {
      id: 's_obj_5',
      partId: 'p_python_objects',
      order: 5,
      type: StepType.SKILL_GATE,
      contentJson: JSON.stringify({
        text: "Фінальна перевірка: створи словник student з ключами name, age, city і виведи city."
      }),
      exerciseJson: JSON.stringify({
        language: 'python',
        starterCode: "# Створи словник student\n\nstudent = {\n  \n}\nprint(student[\"city\"])",
        assertions: [
          { type: 'includes', value: 'student', message: "Словник student має бути створений" },
          { type: 'includes', value: 'name', message: "Додай ключ name" },
          { type: 'includes', value: 'age', message: "Додай ключ age" },
          { type: 'includes', value: 'city', message: "Додай ключ city" },
          { type: 'includes', value: 'print', message: "Виведи city через print" }
        ]
      }),
      published: true
    }
  });

  await prisma.step.upsert({
    where: { id: 's_dom_1' },
    update: {},
    create: { id: 's_dom_1', partId: 'p_python_dom', order: 1, type: StepType.EXPLANATION, contentJson: '{}', published: true }
  });
  await prisma.step.upsert({
    where: { id: 's_loop_1' },
    update: {},
    create: { id: 's_loop_1', partId: 'p_python_loops', order: 1, type: StepType.EXPLANATION, contentJson: '{}', published: true }
  });

  console.log('Courses, Themes, Parts and Steps seeded.');

  const themePlanTemplate = await prisma.promptTemplate.create({
    data: {
      name: 'P-01 Theme Plan',
      description: 'Generate a course theme structure for teacher review.',
      versions: {
        create: {
          version: 1,
          content: 'Generate a structured course theme plan in Ukrainian. Return JSON only.',
          isActive: true
        }
      }
    },
    include: { versions: true }
  });

  const partContentTemplate = await prisma.promptTemplate.create({
    data: {
      name: 'P-02 Part Content',
      description: 'Generate explanation, examples, and practice steps for a course part.',
      versions: {
        create: {
          version: 1,
          content: 'Generate structured lesson part content in Ukrainian. Return JSON only.',
          isActive: true
        }
      }
    },
    include: { versions: true }
  });

  console.log(
    `Seeded prompt versions: ${[
      ...themePlanTemplate.versions.map(version => version.id),
      ...partContentTemplate.versions.map(version => version.id)
    ].join(', ')}`
  );

  // 6. Seed Heatmap Progresses for the 5 students in Group A to match mockup precisely
  // Green = COMPLETED, Yellow = IN_PROGRESS, Red = NOT_STARTED
  const heatmapMockData = [
    { student: 'student-masha', progress: [ProgressStatus.COMPLETED, ProgressStatus.COMPLETED, ProgressStatus.IN_PROGRESS, ProgressStatus.COMPLETED, ProgressStatus.COMPLETED] },
    { student: 'student-petro', progress: [ProgressStatus.COMPLETED, ProgressStatus.IN_PROGRESS, ProgressStatus.NOT_STARTED, ProgressStatus.COMPLETED, ProgressStatus.IN_PROGRESS] },
    { student: 'student-olya', progress: [ProgressStatus.IN_PROGRESS, ProgressStatus.NOT_STARTED, ProgressStatus.NOT_STARTED, ProgressStatus.IN_PROGRESS, ProgressStatus.IN_PROGRESS] },
    { student: 'student-dima', progress: [ProgressStatus.COMPLETED, ProgressStatus.IN_PROGRESS, ProgressStatus.IN_PROGRESS, ProgressStatus.COMPLETED, ProgressStatus.COMPLETED] },
    { student: 'student-oleg', progress: [ProgressStatus.COMPLETED, ProgressStatus.IN_PROGRESS, ProgressStatus.NOT_STARTED, ProgressStatus.COMPLETED, ProgressStatus.IN_PROGRESS] },
  ];

  const partIds = ['p_python_variables', 'p_python_functions', 'p_python_objects', 'p_python_dom', 'p_python_loops'];

  for (const row of heatmapMockData) {
    for (let i = 0; i < partIds.length; i++) {
      const pId = partIds[i];
      const status = row.progress[i];
      await prisma.partProgress.upsert({
        where: { userId_partId: { userId: row.student, partId: pId } },
        update: { status },
        create: { userId: row.student, partId: pId, status }
      });
    }
  }

  // Seeding progress for other students so they don't look completely uninitialized
  const remainingStudents = ['student-sashko', 'student-anya', 'student-nastya'];
  for (const sId of remainingStudents) {
    for (const pId of partIds) {
      await prisma.partProgress.upsert({
        where: { userId_partId: { userId: sId, partId: pId } },
        update: { status: ProgressStatus.COMPLETED },
        create: { userId: sId, partId: pId, status: ProgressStatus.COMPLETED }
      });
    }
  }

  for (const sId of groupBMembers) {
    const statuses = [
      ProgressStatus.COMPLETED,
      ProgressStatus.IN_PROGRESS,
      ProgressStatus.NOT_STARTED,
      ProgressStatus.LOCKED
    ];
    for (let i = 0; i < webParts.length; i++) {
      await prisma.partProgress.upsert({
        where: { userId_partId: { userId: sId, partId: webParts[i].id } },
        update: { status: statuses[i] },
        create: { userId: sId, partId: webParts[i].id, status: statuses[i] }
      });
    }
  }

  console.log('Heatmap progress records mapped.');

  // 7. Active Unlock Requests
  // Petro requested unlock for loops ("Цикли")
  const loopPart = await prisma.coursePart.findUnique({ where: { id: 'p_python_loops' } });
  if (loopPart) {
    await prisma.unlockRequest.create({
      data: {
        id: 'req-unlock-petro',
        userId: 'student-petro',
        partId: loopPart.id,
        status: 'PENDING',
        createdAt: new Date(Date.now() - 60000), // 1 min ago
      }
    });
  }

  // 8. Active Help Requests
  // Masha needs help with functions ("Функції")
  const funcPart = await prisma.coursePart.findUnique({ where: { id: 'p_python_functions' } });
  if (funcPart) {
    await prisma.helpRequest.create({
      data: {
        id: 'req-help-masha',
        userId: 'student-masha',
        partId: funcPart.id,
        stepId: 's_fun_1',
        status: 'OPEN',
        message: 'Не розумію, як працює return у функціях.',
        createdAt: new Date(Date.now() - 300000), // 5 mins ago
      }
    });
  }

  // 9. Recent Submissions (Activities)
  // - Oleg is stuck on step 3 (20 min ago)
  await prisma.submission.create({
    data: {
      id: 'sub-stuck-oleg',
      userId: 'student-oleg',
      stepId: 's_obj_3',
      code: 'dog = { "name": "Сірко" "breed": "лайка" }',
      result: 'SyntaxError: Unexpected identifier',
      isCorrect: false,
      attempts: 5,
      createdAt: new Date(Date.now() - 1200000), // 20 mins ago
    }
  });

  // - Masha completed variables (2 hours ago)
  await prisma.submission.create({
    data: {
      id: 'sub-comp-masha',
      userId: 'student-masha',
      stepId: 's_var_1',
      code: 'name = "Masha"',
      result: '',
      isCorrect: true,
      attempts: 1,
      createdAt: new Date(Date.now() - 7200000), // 2 hours ago
    }
  });

  // - Anya completed Objects Skill Gate (yesterday)
  await prisma.submission.create({
    data: {
      id: 'sub-gate-anya',
      userId: 'student-anya',
      stepId: 's_obj_1',
      code: 'cat = { "name": "Аня" }\nprint(cat["name"])',
      result: '',
      isCorrect: true,
      attempts: 1,
      createdAt: new Date(Date.now() - 86400000), // yesterday
    }
  });

  // 10. Active Live Lesson Session with Presence representation (Stats online count)
  const session = await prisma.lessonSession.create({
    data: {
      id: 's_live_session_python_a',
      groupId: 'g_python_a',
      active: true,
    }
  });

  const presenceStates = [
    { uId: 'student-masha', state: 'active' },
    { uId: 'student-petro', state: 'help_requested' },
    { uId: 'student-olya', state: 'active' },
    { uId: 'student-dima', state: 'active' },
    { uId: 'student-oleg', state: 'stuck' },
  ];

  for (const p of presenceStates) {
    await prisma.lessonPresence.create({
      data: {
        sessionId: session.id,
        userId: p.uId,
        state: p.state,
      }
    });
  }

  await prisma.homework.upsert({
    where: { id: 'hw-python-objects-group-a' },
    update: {
      title: "Домашнє завдання: Об'єкти",
      courseId: coursePython.id,
      deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      tasksJson: JSON.stringify([
        {
          id: 'hw-1',
          layer: 'A',
          type: 'predict_output',
          title: 'Передбач значення',
          prompt: 'Що виведе console.log(user.city)?',
          code: 'const user = { name: "Діма", age: 15, city: "Київ" };\\nconsole.log(user.city);',
          answer: 'Київ'
        },
        {
          id: 'hw-2',
          layer: 'A',
          type: 'fix_bug',
          title: 'Знайди помилку',
          prompt: 'Знайди пропущений символ в обʼєкті cat.',
          code: 'const cat = {\\n  name: "Мурка"\\n  age: 4\\n};',
          answer: 'Кома після "Мурка"'
        },
        {
          id: 'hw-3',
          layer: 'B',
          type: 'code_edit',
          title: 'Додай поле',
          prompt: 'Додай hobby до обʼєкта student.',
          answer: 'hobby'
        },
        {
          id: 'hw-4',
          layer: 'C',
          type: 'code_write',
          title: 'Створи обʼєкт самостійно',
          prompt: 'Створи object phone з полями brand, model, price.',
          answer: 'phone'
        },
        {
          id: 'hw-5',
          layer: 'explain',
          type: 'explain',
          title: 'Поясни своїми словами',
          prompt: 'Навіщо коми між полями обʼєкта?',
          answer: 'Кома розділяє поля.'
        }
      ])
    },
    create: {
      id: 'hw-python-objects-group-a',
      title: "Домашнє завдання: Об'єкти",
      courseId: coursePython.id,
      deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      tasksJson: JSON.stringify([
        { id: 'hw-1', layer: 'A', type: 'predict_output', title: 'Передбач значення', prompt: 'Що виведе console.log(user.city)?', code: 'const user = { name: "Діма", age: 15, city: "Київ" };\\nconsole.log(user.city);', answer: 'Київ' },
        { id: 'hw-2', layer: 'A', type: 'fix_bug', title: 'Знайди помилку', prompt: 'Знайди пропущений символ в обʼєкті cat.', code: 'const cat = {\\n  name: "Мурка"\\n  age: 4\\n};', answer: 'Кома після "Мурка"' },
        { id: 'hw-3', layer: 'B', type: 'code_edit', title: 'Додай поле', prompt: 'Додай hobby до обʼєкта student.', answer: 'hobby' },
        { id: 'hw-4', layer: 'C', type: 'code_write', title: 'Створи обʼєкт самостійно', prompt: 'Створи object phone з полями brand, model, price.', answer: 'phone' },
        { id: 'hw-5', layer: 'explain', type: 'explain', title: 'Поясни своїми словами', prompt: 'Навіщо коми між полями обʼєкта?', answer: 'Кома розділяє поля.' }
      ])
    }
  });

  console.log('Active lesson session & presences seeded.');
  console.log('Database seeded successfully with high fidelity mockup data!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
