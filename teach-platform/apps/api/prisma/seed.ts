import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding database...');

  // Ensure course exists
  const course = await prisma.course.upsert({
    where: { id: 'c_python' },
    update: {},
    create: {
      id: 'c_python',
      title: 'Python Основи',
      icon: '🐍',
      description: 'Базовий курс з Python',
    },
  });

  // Theme 1
  const theme1 = await prisma.theme.upsert({
    where: { id: 't_1' },
    update: {},
    create: {
      id: 't_1',
      title: 'Вступ',
      order: 1,
      courseId: course.id,
    },
  });

  await prisma.coursePart.upsert({
    where: { id: 'p_1_1' },
    update: {},
    create: {
      id: 'p_1_1',
      title: 'Встановлення Python',
      order: 1,
      stepsCount: 5,
      themeId: theme1.id,
    },
  });

  await prisma.coursePart.upsert({
    where: { id: 'p_1_2' },
    update: {},
    create: {
      id: 'p_1_2',
      title: 'Перша програма',
      order: 2,
      stepsCount: 7,
      themeId: theme1.id,
    },
  });

  // Theme 2
  const theme2 = await prisma.theme.upsert({
    where: { id: 't_2' },
    update: {},
    create: {
      id: 't_2',
      title: 'Змінні та типи',
      order: 2,
      courseId: course.id,
    },
  });

  await prisma.coursePart.upsert({
    where: { id: 'p_2_1' },
    update: {},
    create: {
      id: 'p_2_1',
      title: 'Створення змінних',
      order: 1,
      stepsCount: 4,
      themeId: theme2.id,
    },
  });

  await prisma.coursePart.upsert({
    where: { id: 'p_2_2' },
    update: {},
    create: {
      id: 'p_2_2',
      title: 'Зміна властивостей',
      order: 2,
      stepsCount: 6,
      themeId: theme2.id,
    },
  });

  // Users
  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@skillforge.com' },
    update: {},
    create: {
      id: 'teacher-1',
      email: 'teacher@skillforge.com',
      name: 'Інна',
      role: 'TEACHER',
      avatarInitials: 'ІВ',
    },
  });

  const masha = await prisma.user.upsert({
    where: { email: 'masha@skillforge.com' },
    update: {},
    create: {
      id: 'student-masha',
      email: 'masha@skillforge.com',
      name: 'Маша К.',
      role: 'STUDENT',
      avatarInitials: 'МК',
    },
  });

  const petro = await prisma.user.upsert({
    where: { email: 'petro@skillforge.com' },
    update: {},
    create: {
      id: 'student-petro',
      email: 'petro@skillforge.com',
      name: 'Петро',
      role: 'STUDENT',
      avatarInitials: 'ПК',
    },
  });

  // Homework
  const hw = await prisma.homework.upsert({
    where: { id: 'hw-1' },
    update: {},
    create: {
      id: 'hw-1',
      title: 'Групове ДЗ: Змінні та типи',
      courseId: course.id,
      tasksJson: JSON.stringify([{ id: 1, type: 'predict', code: 'console.log(user.city)' }]),
    },
  });

  // Progress for Masha
  await prisma.partProgress.upsert({
    where: { userId_partId: { userId: masha.id, partId: 'p_1_1' } },
    update: {},
    create: {
      userId: masha.id,
      partId: 'p_1_1',
      status: 'COMPLETED',
    }
  });
  await prisma.partProgress.upsert({
    where: { userId_partId: { userId: masha.id, partId: 'p_1_2' } },
    update: {},
    create: {
      userId: masha.id,
      partId: 'p_1_2',
      status: 'COMPLETED',
    }
  });
  await prisma.partProgress.upsert({
    where: { userId_partId: { userId: masha.id, partId: 'p_2_1' } },
    update: {},
    create: {
      userId: masha.id,
      partId: 'p_2_1',
      status: 'IN_PROGRESS',
    }
  });

  console.log('Database seeded with course data, users, and progress!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
