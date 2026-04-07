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

// ─── Date helpers ────────────────────────────────────────────────────────────

function getWorkDays(year: number, month: number, upToDay?: number): string[] {
  const daysInMonth = new Date(year, month, 0).getDate(); // month is 1-based here
  const lastDay = upToDay ? Math.min(upToDay, daysInMonth) : daysInMonth;
  const days: string[] = [];

  for (let d = 1; d <= lastDay; d++) {
    const date = new Date(year, month - 1, d);
    const dow = date.getDay();
    if (dow !== 0 && dow !== 6) {
      days.push(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
  }
  return days;
}

function getPreviousMonth(): { year: number; month: number } {
  const now = new Date();
  const m = now.getMonth(); // 0-based
  return m === 0
    ? { year: now.getFullYear() - 1, month: 12 }
    : { year: now.getFullYear(), month: m }; // m is already 1-based for prev month
}

// ─── Workload profiles ───────────────────────────────────────────────────────

type WorkloadProfile = 'zero' | 'low' | 'moderate' | 'near_capacity' | 'overloaded';

const profileConfig: Record<
  WorkloadProfile,
  { minDays: number; maxDays: number; minHours: number; maxHours: number; logProbability: number }
> = {
  zero: { minDays: 0, maxDays: 0, minHours: 0, maxHours: 0, logProbability: 0 },
  low: { minDays: 3, maxDays: 6, minHours: 1, maxHours: 4, logProbability: 0.3 },
  moderate: { minDays: 8, maxDays: 14, minHours: 3, maxHours: 7, logProbability: 0.6 },
  near_capacity: { minDays: 15, maxDays: 18, minHours: 6, maxHours: 8, logProbability: 0.8 },
  overloaded: { minDays: 18, maxDays: 22, minHours: 7, maxHours: 10, logProbability: 0.9 },
};

function assignProfiles(users: { id: string }[]): Record<string, WorkloadProfile> {
  const profiles: Record<string, WorkloadProfile> = {};
  const shuffled = faker.helpers.shuffle([...users]);

  shuffled.forEach((user, i) => {
    const pct = i / shuffled.length;
    if (pct < 0.1) profiles[user.id] = 'zero';
    else if (pct < 0.25) profiles[user.id] = 'low';
    else if (pct < 0.65) profiles[user.id] = 'moderate';
    else if (pct < 0.8) profiles[user.id] = 'near_capacity';
    else profiles[user.id] = 'overloaded';
  });

  return profiles;
}

async function generateTimeFrames(
  userProjects: { userId: string; projectId: string }[],
  workDays: string[],
  profiles: Record<string, WorkloadProfile>,
  mode: 'full_month' | 'partial_month'
) {
  let count = 0;

  // Group userProjects by userId to control total hours per user
  const projectsByUser: Record<string, string[]> = {};
  for (const up of userProjects) {
    if (!projectsByUser[up.userId]) projectsByUser[up.userId] = [];
    projectsByUser[up.userId].push(up.projectId);
  }

  for (const [userId, projectIds] of Object.entries(projectsByUser)) {
    const profile = profiles[userId] ?? 'moderate';
    const cfg = profileConfig[profile];
    if (cfg.maxDays === 0) continue;

    if (mode === 'full_month') {
      // Calculate target hours for this profile
      // norm is 160 for full-time, but we don't know format here — target by profile
      const targetHoursRange = {
        low: { min: 15, max: 45 },
        moderate: { min: 60, max: 130 },
        near_capacity: { min: 140, max: 158 },
        overloaded: { min: 170, max: 210 },
      } as Record<string, { min: number; max: number }>;

      const range = targetHoursRange[profile];
      if (!range) continue;

      const targetHours = faker.number.float({ min: range.min, max: range.max, fractionDigits: 1 });

      // Distribute hours across days and projects
      const daysCount = faker.number.int({
        min: cfg.minDays,
        max: Math.min(cfg.maxDays, workDays.length),
      });
      const days = faker.helpers.arrayElements(workDays, daysCount);
      const hoursPerEntry = targetHours / (days.length * Math.min(projectIds.length, 3));

      // Use at most 3 projects to distribute hours
      const activeProjects = faker.helpers.arrayElements(
        projectIds,
        Math.min(projectIds.length, 3)
      );

      for (const day of days) {
        for (const projectId of activeProjects) {
          const hours = Math.max(
            0.5,
            faker.number.float({
              min: hoursPerEntry * 0.6,
              max: hoursPerEntry * 1.4,
              fractionDigits: 2,
            })
          );

          try {
            await prisma.timeFrame.create({
              data: {
                userId,
                projectId,
                date: new Date(day),
                hours,
                description: faker.lorem.sentence(),
              },
            });
            count++;
          } catch {
            /* duplicate */
          }
        }
      }
    } else {
      // Partial month: for each available day, decide probabilistically
      const activeProjects = faker.helpers.arrayElements(
        projectIds,
        Math.min(projectIds.length, 2)
      );

      for (const day of workDays) {
        if (Math.random() > cfg.logProbability) continue;

        for (const projectId of activeProjects) {
          try {
            await prisma.timeFrame.create({
              data: {
                userId,
                projectId,
                date: new Date(day),
                hours: faker.number.float({
                  min: cfg.minHours,
                  max: cfg.maxHours,
                  fractionDigits: 2,
                }),
                description: faker.lorem.sentence(),
              },
            });
            count++;
          } catch {
            /* duplicate */
          }
        }
      }
    }
  }

  return count;
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const userCount = await prisma.user.count();
  if (userCount > 0) {
    console.log('Database already seeded, skipping...');
    return;
  }

  console.log('Seeding database...');

  await prisma.$transaction([
    prisma.timeFrame.deleteMany(),
    prisma.ptoEntry.deleteMany(),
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

  // ─── Date periods ────────────────────────────────────────────────────────

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1-based
  const today = now.getDate();

  const prev = getPreviousMonth();

  const prevMonthWorkDays = getWorkDays(prev.year, prev.month);
  const currentMonthWorkDays = getWorkDays(currentYear, currentMonth, today);

  console.log(`Previous month: ${prev.month}/${prev.year} — ${prevMonthWorkDays.length} work days`);
  console.log(
    `Current month:  ${currentMonth}/${currentYear} — ${currentMonthWorkDays.length} work days (up to today)`
  );

  // ─── Users ──────────────────────────────────────────────────────────────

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

  // ─── Projects ──────────────────────────────────────────────────────────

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

  // ─── Technologies ──────────────────────────────────────────────────────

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

  // ─── Project tech stacks ───────────────────────────────────────────────

  for (const project of projects) {
    const stack = faker.helpers.arrayElements(techs, faker.number.int({ min: 2, max: 6 }));
    await prisma.project.update({
      where: { id: project.id },
      data: { technologies: { connect: stack.map(tech => ({ id: tech.id })) } },
    });
  }

  // ─── User-Project assignments ──────────────────────────────────────────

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

  // ─── TimeFrame generation ──────────────────────────────────────────────

  const userProjects = await prisma.userProject.findMany({
    include: { user: true, project: true },
  });

  const profiles = assignProfiles(users);

  // Previous month — full
  const prevCount = await generateTimeFrames(
    userProjects,
    prevMonthWorkDays,
    profiles,
    'full_month'
  );
  console.log(`Created ${prevCount} TimeFrame entries for ${prev.month}/${prev.year}`);

  // Current month — partial (up to today)
  if (currentMonthWorkDays.length > 0) {
    const curCount = await generateTimeFrames(
      userProjects,
      currentMonthWorkDays,
      profiles,
      'partial_month'
    );
    console.log(
      `Created ${curCount} TimeFrame entries for ${currentMonth}/${currentYear} (up to today)`
    );
  } else {
    console.log('No work days in current month yet — skipping');
  }

  // ─── Set user positions ────────────────────────────────────────────────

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

  // ─── PTO — both months ────────────────────────────────────────────────

  const prevMidDay = prevMonthWorkDays[Math.floor(prevMonthWorkDays.length / 2)];
  for (const user of users) {
    if (Math.random() < 0.3) {
      await prisma.ptoEntry.create({
        data: {
          userId: user.id,
          date: new Date(prevMidDay),
          hours: faker.helpers.arrayElement([8, 16, 24]),
          note: 'Vacation',
        },
      });
    }
  }

  if (currentMonthWorkDays.length > 0) {
    for (const user of users) {
      if (Math.random() < 0.15) {
        await prisma.ptoEntry.create({
          data: {
            userId: user.id,
            date: new Date(currentMonthWorkDays[0]),
            hours: faker.helpers.arrayElement([4, 8]),
            note: 'PTO',
          },
        });
      }
    }
  }

  console.log('Created PTO entries');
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
