import {
  PrismaClient,
  ProjectStatus,
  UserWorkFormat,
  UserStatus,
  UserProjectStatus,
  UserProjectPosition,
} from '../generated/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  await prisma.$transaction([
    prisma.timeFrame.deleteMany(),
    prisma.userProject.deleteMany(),
    prisma.userTechnology.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.chatMessage.deleteMany(),
    prisma.chat.deleteMany(),
    prisma.project.deleteMany(),
    prisma.technology.deleteMany(),
    prisma.user.deleteMany(),
  ]);
  console.log('Cleaned existing data');

  const USERS_COUNT = 35;
  const PM_COUNT = 5;
  const PROJECTS_COUNT = 20;

  const users = await Promise.all(
    Array.from({ length: USERS_COUNT }).map((_, i) =>
      prisma.user.create({
        data: {
          email: faker.internet.email(),
          realName: faker.person.fullName(),
          username: faker.internet.username() + '_' + i,
          discordId: faker.string.numeric(18),
          status: UserStatus.ACTIVE,
          workFormat: faker.helpers.arrayElement(Object.values(UserWorkFormat)),
          avatarUrl: `https://randomuser.me/api/portraits/${faker.helpers.arrayElement([
            'men',
            'women',
          ])}/${faker.number.int({ min: 1, max: 99 })}.jpg`,
        },
      })
    )
  );
  console.log(`Created ${users.length} users`);

  const managers = faker.helpers.shuffle(users).slice(0, PM_COUNT);
  console.log(`Selected ${managers.length} PMs`);

  const DOMAINS = [
    'FoodTech',
    'FinTech',
    'HealthTech',
    'EdTech',
    'E-commerce',
    'Logistics',
    'SaaS',
    'B2B',
  ];

  const projects = await Promise.all(
    Array.from({ length: PROJECTS_COUNT }).map(() =>
      prisma.project.create({
        data: {
          name: faker.company.name(),
          status: faker.helpers.arrayElement(Object.values(ProjectStatus)),
          emoji: faker.internet.emoji(),
          description: faker.lorem.paragraphs(faker.number.int({ min: 1, max: 3 })),
          billingType: faker.helpers.arrayElement(['BILLABLE', 'NON_BILLABLE']),
          domain: faker.helpers.arrayElement(DOMAINS),
          startDate: faker.date.between({ from: '2024-01-01', to: '2026-01-01' }),
        },
      })
    )
  );
  console.log(`Created ${projects.length} projects`);

  for (const project of projects) {
    if (Math.random() < 0.9) {
      const manager = faker.helpers.arrayElement(managers);
      await prisma.project.update({
        where: { id: project.id },
        data: { projectManagerId: manager.id },
      });
    }
  }

  await prisma.technology.createMany({
    data: [
      { name: 'React', type: 'FRONTEND' },
      { name: 'Next.js', type: 'FRONTEND' },
      { name: 'Node.js', type: 'BACKEND' },
      { name: 'NestJS', type: 'BACKEND' },
      { name: 'PostgreSQL', type: 'GENERAL' },
      { name: 'Docker', type: 'GENERAL' },
      { name: 'Figma', type: 'DESIGN' },
      { name: 'ChatGPT', type: 'AI' },
    ],
  });

  const techs = await prisma.technology.findMany();

  for (const user of users.slice(3)) {
    const userTechs = faker.helpers.arrayElements(techs, faker.number.int({ min: 2, max: 5 }));
    for (const tech of userTechs) {
      await prisma.userTechnology.create({
        data: {
          userId: user.id,
          technologyId: tech.id,
          rating: faker.number.int({ min: 0, max: 10 }),
        },
      });
    }
  }

  for (const project of projects) {
    const stack = faker.helpers.arrayElements(techs, faker.number.int({ min: 2, max: 6 }));

    await prisma.project.update({
      where: { id: project.id },
      data: {
        technologies: {
          connect: stack.map(tech => ({ id: tech.id })),
        },
      },
    });
  }

  const assignedUsers = faker.helpers.shuffle(users).slice(0, Math.floor(users.length * 0.95));
  for (const project of projects) {
    const memberCount = faker.number.int({ min: 1, max: 6 });
    const members = faker.helpers.shuffle(assignedUsers).slice(0, memberCount);

    for (const user of members) {
      await prisma.userProject.create({
        data: {
          userId: user.id,
          projectId: project.id,
          status: UserProjectStatus.ACTIVE,
          position: faker.helpers.arrayElement(Object.values(UserProjectPosition)),
        },
      });
    }
  }

  const projectsWithManagers = await prisma.project.findMany();
  for (const project of projectsWithManagers) {
    if (project.projectManagerId) {
      await prisma.userProject.upsert({
        where: {
          userId_projectId: {
            userId: project.projectManagerId,
            projectId: project.id,
          },
        },
        update: {},
        create: {
          userId: project.projectManagerId,
          projectId: project.id,
          status: UserProjectStatus.ACTIVE,
          position: UserProjectPosition.PROJECT_MANAGER,
        },
      });
    }
  }

  const userProjects = await prisma.userProject.findMany({
    include: { user: true, project: true },
  });

  const marchWorkDays = [
    '2026-03-02',
    '2026-03-03',
    '2026-03-04',
    '2026-03-05',
    '2026-03-06',
    '2026-03-09',
    '2026-03-10',
    '2026-03-11',
    '2026-03-12',
    '2026-03-13',
    '2026-03-16',
    '2026-03-17',
    '2026-03-18',
    '2026-03-19',
    '2026-03-20',
    '2026-03-23',
    '2026-03-24',
    '2026-03-25',
    '2026-03-26',
    '2026-03-27',
    '2026-03-30',
    '2026-03-31',
  ];

  for (const up of userProjects) {
    const days = faker.helpers.arrayElements(marchWorkDays, faker.number.int({ min: 3, max: 10 }));

    for (const day of days) {
      try {
        await prisma.timeFrame.create({
          data: {
            userId: up.userId,
            projectId: up.projectId,
            date: new Date(day),
            hours: faker.number.float({ min: 1, max: 8, fractionDigits: 2 }),
            description: faker.lorem.sentence(),
          },
        });
      } catch {
        // Ігноруємо duplicate (той самий userId+projectId+date)
      }
    }
  }

  console.log('Created TimeFrame entries');

  for (const user of users) {
    const firstProject = await prisma.userProject.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'asc' },
    });

    if (firstProject) {
      await prisma.user.update({
        where: { id: user.id },
        data: { position: firstProject.position },
      });
    }
  }

  for (const user of users) {
    if (Math.random() < 0.3) {
      await prisma.ptoEntry.create({
        data: {
          userId: user.id,
          date: new Date('2026-03-10'),
          hours: faker.helpers.arrayElement([8, 16, 24]),
          note: 'Vacation',
        },
      });
    }
  }

  console.log('Seeding completed!');
}

main()
  .catch(e => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
