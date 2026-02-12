import {
  PrismaClient,
  ProjectStatus,
  UserWorkFormat,
  UserStatus,
  UserProjectStatus,
  UserProjectPosition,
} from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clean existing data
  await prisma.userProject.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  const USERS_COUNT = 35;
  const PM_COUNT = 5;
  const PROJECTS_COUNT = 20;

  console.log('🗑️  Cleaned existing data');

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
        },
      })
    )
  );

  console.log(`👤 Created ${users.length} users`);

  const managers = faker.helpers.shuffle(users).slice(0, PM_COUNT);
  console.log(`🧑‍💼 Selected ${managers.length} PMs`);

  const projects = await Promise.all(
    Array.from({ length: PROJECTS_COUNT }).map(() =>
      prisma.project.create({
        data: {
          name: faker.company.name(),
          status: faker.helpers.arrayElement(Object.values(ProjectStatus)),
          emoji: faker.internet.emoji(),
        },
      })
    )
  );

  console.log(`📦 Created ${projects.length} projects`);

  for (const project of projects) {
    if (Math.random() < 0.9) {
      const manager = faker.helpers.arrayElement(managers);

      await prisma.project.update({
        where: { id: project.id },
        data: { projectManagerId: manager.id },
      });
    }
  }

  const assignedUsersCount = Math.floor(users.length * 0.95);
  const assignedUsers = faker.helpers.shuffle(users).slice(0, assignedUsersCount);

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

  console.log('\n✨ Seeding completed!');
}

main()
  .catch(e => {
    console.error('❌ Error seeding database:', e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
