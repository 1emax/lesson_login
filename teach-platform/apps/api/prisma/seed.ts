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

  console.log('Database seeded with course data!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
