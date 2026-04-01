import { tool } from 'ai';
import { z } from 'zod';
import { PrismaService, TechnologyType, UserWorkFormat } from '@time-tracking-app/database';
import { WorkloadAggregator } from '../workload.aggregator';

const FULL_TIME_NORM = 160;

export function buildChatTools(prisma: PrismaService, aggregator: WorkloadAggregator) {
  return {
    getEmployees: tool({
      description: `
        Retrieves employees with their skills, active projects and current month workload.
        Use for skill/category/all-employee queries WITHOUT availability or overload filtering.
        If the user asks for available or overloaded employees, use getWorkload instead.
      `,
      inputSchema: z.object({
        technology: z
          .string()
          .optional()
          .describe('Exact technology name only when explicitly stated by the user.'),
      }),

      execute: async ({ technology }) => {
        try {
          const cleanTechnology = technology?.trim() || undefined;
          const knownTypes = ['backend', 'frontend', 'design', 'ai'];
          const isTechnologyActuallyAType =
            cleanTechnology && knownTypes.includes(cleanTechnology.toLowerCase());
          const effectiveTechnology = isTechnologyActuallyAType ? undefined : cleanTechnology;

          const employees = await prisma.user.findMany({
            where: {
              status: 'ACTIVE',
              ...(effectiveTechnology && {
                technologies: {
                  some: {
                    technology: { name: { equals: effectiveTechnology, mode: 'insensitive' } },
                  },
                },
              }),
            },
            select: {
              id: true,
              realName: true,
              username: true,
              position: true,
              workFormat: true,
              technologies: {
                select: { rating: true, technology: { select: { name: true, type: true } } },
                orderBy: { rating: 'desc' },
                take: 5,
              },
              projects: {
                where: { status: 'ACTIVE' },
                select: {
                  position: true,
                  project: {
                    select: {
                      id: true,
                      name: true,
                      projectManager: { select: { realName: true } },
                    },
                  },
                },
              },
            },
          });

          if (employees.length === 0 && cleanTechnology) {
            const similar = await prisma.user.findMany({
              where: { status: 'ACTIVE' },
              select: {
                realName: true,
                technologies: {
                  select: { technology: { select: { name: true } } },
                  orderBy: { rating: 'desc' },
                  take: 3,
                },
              },
              take: 5,
            });

            return {
              found: [],
              notFoundMessage: `No employees found with "${cleanTechnology}" skill.`,
              suggestions: similar.map(s => ({
                name: s.realName ?? 'Unknown',
                skills: s.technologies.map(t => t.technology.name),
              })),
            };
          }

          const workFormatMap: Record<string, string> = Object.fromEntries(
            employees.map(e => [e.id, e.workFormat])
          );
          const workloadMap = await aggregator.compute(
            employees.map(e => e.id),
            workFormatMap
          );

          return {
            found: employees.map(emp => {
              const wl = workloadMap[emp.id];
              const skillNames = emp.technologies.map(t => t.technology.name);

              return {
                id: emp.id,
                name: emp.realName ?? emp.username ?? 'Unknown',
                position: emp.position,
                workFormat: emp.workFormat,
                skillsLabel: skillNames.length ? skillNames.join(', ') : 'No skills listed',
                skills: skillNames,
                activeProjects: emp.projects.map(p => ({
                  name: p.project.name,
                  position: p.position,
                  pm: p.project.projectManager?.realName ?? null,
                })),
                employedTime: {
                  totalLogged: wl?.totalLogged ?? 0,
                  norm: wl?.norm ?? FULL_TIME_NORM,
                  loadPct: wl?.loadPct ?? 0,
                  billableHours: wl?.billableHours ?? 0,
                  nonBillableHours: wl?.nonBillableHours ?? 0,
                  ptoHours: wl?.ptoHours ?? 0,
                  untrackedHours: wl?.untrackedHours ?? 0,
                  billablePct: wl?.billablePct ?? 0,
                  nonBillablePct: wl?.nonBillablePct ?? 0,
                  untrackedPct: wl?.untrackedPct ?? 0,
                },
              };
            }),
            summary: { totalFound: employees.length },
          };
        } catch (error) {
          console.error('getEmployees error:', error);
          return { status: 'error', code: 'DB_ERROR' };
        }
      },
    }),

    getWorkload: tool({
      description: `
        Retrieves workload for employees this month.
        Use for: available/free employees, overloaded/overtime employees, part-time load,
        and combined filters (skill + availability, domain + availability).
        Defaults to CURRENT month — do not pass year/month unless user specifies.
      `,
      inputSchema: z.object({
        availableOnly: z
          .boolean()
          .optional()
          .describe('true only for available/free employee queries.'),
        overloadedOnly: z
          .boolean()
          .optional()
          .describe('true only for overloaded/overtime queries.'),
        workFormat: z
          .enum(['FULL_TIME', 'PART_TIME'])
          .optional()
          .describe('Only when user explicitly says part-time or full-time.'),
        technology: z
          .string()
          .optional()
          .describe('Exact technology name only when explicitly stated.'),
        technologyType: z
          .enum(['BACKEND', 'FRONTEND', 'DESIGN', 'AI'])
          .optional()
          .describe('Category only when explicitly stated.'),
        projectDomain: z
          .string()
          .optional()
          .describe('Project domain only when explicitly stated.'),
      }),

      execute: async ({
        availableOnly,
        overloadedOnly,
        workFormat,
        technology,
        technologyType,
        projectDomain,
      }) => {
        try {
          const cleanTechnology = technology?.trim() || undefined;
          const cleanDomain = projectDomain?.trim() || undefined;
          const knownTypes = ['backend', 'frontend', 'design', 'ai'];
          const isTechnologyActuallyAType =
            cleanTechnology && knownTypes.includes(cleanTechnology.toLowerCase());
          const effectiveTechnology = isTechnologyActuallyAType ? undefined : cleanTechnology;
          const effectiveTechnologyType = effectiveTechnology ? undefined : technologyType;
          const effectiveWorkFormat = workFormat as UserWorkFormat | undefined;

          const employees = await prisma.user.findMany({
            where: {
              status: 'ACTIVE',
              ...(effectiveWorkFormat && { workFormat: effectiveWorkFormat }),
              ...(effectiveTechnology && {
                technologies: {
                  some: {
                    technology: { name: { equals: effectiveTechnology, mode: 'insensitive' } },
                  },
                },
              }),
              ...(effectiveTechnologyType && {
                technologies: {
                  some: { technology: { type: effectiveTechnologyType as TechnologyType } },
                },
              }),
              ...(cleanDomain && {
                projects: {
                  some: {
                    status: 'ACTIVE',
                    project: { domain: { equals: cleanDomain, mode: 'insensitive' } },
                  },
                },
              }),
            },
            select: {
              id: true,
              realName: true,
              username: true,
              workFormat: true,
              position: true,
              technologies: {
                select: { technology: { select: { name: true, type: true } } },
                orderBy: { rating: 'desc' },
                take: 3,
              },
              projects: {
                where: { status: 'ACTIVE' },
                select: {
                  position: true,
                  project: {
                    select: {
                      id: true,
                      name: true,
                      domain: true,
                      projectManager: { select: { realName: true } },
                    },
                  },
                },
              },
            },
          });

          if (employees.length === 0) {
            return {
              found: [],
              summary: { totalFound: 0, availableCount: 0, overloadedCount: 0, avgLoadPct: 0 },
            };
          }

          const workFormatMap: Record<string, string> = Object.fromEntries(
            employees.map(e => [e.id, e.workFormat])
          );
          const workloadMap = await aggregator.compute(
            employees.map(e => e.id),
            workFormatMap
          );

          let results = employees.map(emp => {
            const wl = workloadMap[emp.id];
            const skillNames = emp.technologies.map(t => t.technology.name);

            const perProject =
              cleanDomain && wl?.perProject
                ? wl.perProject.filter(
                    p => p.projectDomain?.toLowerCase() === cleanDomain.toLowerCase()
                  )
                : (wl?.perProject ?? []);

            return {
              id: emp.id,
              name: emp.realName ?? emp.username ?? 'Unknown',
              position: emp.position,
              workFormat: emp.workFormat,
              skillsLabel: skillNames.length ? skillNames.join(', ') : 'No skills listed',
              skills: skillNames,
              activeProjects: emp.projects.map(p => ({
                name: p.project.name,
                domain: p.project.domain ?? null,
                position: p.position,
                pm: p.project.projectManager?.realName ?? null,
              })),
              employedTime: {
                billableHours: wl?.billableHours ?? 0,
                nonBillableHours: wl?.nonBillableHours ?? 0,
                ptoHours: wl?.ptoHours ?? 0,
                totalLogged: wl?.totalLogged ?? 0,
                norm: wl?.norm ?? FULL_TIME_NORM,
                loadPct: wl?.loadPct ?? 0,
                overtimeHours: wl?.overtimeHours ?? 0,
                untrackedHours: wl?.untrackedHours ?? 0,
                billablePct: wl?.billablePct ?? 0,
                nonBillablePct: wl?.nonBillablePct ?? 0,
                untrackedPct: wl?.untrackedPct ?? 0,
              },
              perProject: perProject.map(p => ({
                projectName: p.projectName,
                projectDomain: p.projectDomain,
                hours: p.hours,
                billingType: p.billingType,
                pm: p.pm,
              })),
            };
          });

          if (availableOnly) results = results.filter(r => r.employedTime.loadPct < 100);
          if (overloadedOnly) results = results.filter(r => r.employedTime.loadPct > 100);

          results.sort((a, b) =>
            overloadedOnly
              ? b.employedTime.loadPct - a.employedTime.loadPct
              : a.employedTime.loadPct - b.employedTime.loadPct
          );

          const availableCount = results.filter(r => r.employedTime.loadPct < 100).length;
          const overloadedCount = results.filter(r => r.employedTime.loadPct > 100).length;
          const avgLoadPct = results.length
            ? Math.round(
                results.reduce((sum, r) => sum + r.employedTime.loadPct, 0) / results.length
              )
            : 0;

          return {
            found: results,
            summary: { totalFound: results.length, availableCount, overloadedCount, avgLoadPct },
          };
        } catch (error) {
          console.error('getWorkload error:', error);
          return { status: 'error', code: 'DB_ERROR' };
        }
      },
    }),

    getProjects: tool({
      description: `
        Retrieves projects with team members and hours logged per member this month.
        Use for: project team lookup, projects by PM, projects by domain.
        Always uses CURRENT month for hours — never pass year or month.
        Never pass pmName or domain as empty strings.
      `,
      inputSchema: z.object({
        projectName: z.string().optional().describe('Partial or full project name.'),
        pmName: z.string().optional().describe('PM full or partial name.'),
        domain: z.string().optional().describe('Project domain.'),
      }),

      execute: async ({ projectName, pmName, domain }) => {
        try {
          const now = new Date();
          const y = now.getUTCFullYear();
          const m = now.getUTCMonth() + 1;
          const monthStart = new Date(Date.UTC(y, m - 1, 1));
          const nextMonthStart = new Date(Date.UTC(y, m, 1));

          const cleanProjectName = projectName?.trim() || undefined;
          const cleanPmName = pmName?.trim() || undefined;
          const cleanDomain = domain?.trim() || undefined;

          const projects = await prisma.project.findMany({
            where: {
              ...(cleanProjectName && {
                OR: cleanProjectName.split(/\s+/).map(word => ({
                  name: { contains: word, mode: 'insensitive' },
                })),
              }),
              ...(cleanDomain && { domain: { equals: domain, mode: 'insensitive' } }),
              ...(cleanPmName && {
                projectManager: { realName: { contains: pmName, mode: 'insensitive' } },
              }),
            },
            include: {
              projectManager: { select: { id: true, realName: true, username: true } },
              users: {
                where: { status: 'ACTIVE' },
                include: {
                  user: {
                    select: {
                      id: true,
                      realName: true,
                      username: true,
                      workFormat: true,
                      technologies: {
                        select: { technology: { select: { name: true } } },
                        orderBy: { rating: 'desc' },
                        take: 3,
                      },
                    },
                  },
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          });

          if (projects.length === 0) {
            return { found: [], message: 'No projects found matching the criteria.' };
          }

          const allUserIds = [...new Set(projects.flatMap(p => p.users.map(u => u.userId)))];
          const workFormatMap: Record<string, string> = {};
          projects.forEach(project =>
            project.users.forEach(u => {
              workFormatMap[u.userId] = u.user.workFormat;
            })
          );

          const workloadMap = await aggregator.computeForPeriod(
            allUserIds,
            workFormatMap,
            monthStart,
            nextMonthStart
          );

          const result = projects.map(project => {
            const teamMembers = project.users.map(up => {
              const wl = workloadMap[up.userId];
              const hoursOnProject =
                wl?.perProject.find(p => p.projectId === project.id)?.hours ?? 0;

              return {
                id: up.userId,
                name: up.user.realName ?? up.user.username ?? 'Unknown',
                position: up.position,
                workFormat: up.user.workFormat,
                skills: up.user.technologies.map(t => t.technology.name),
                hoursOnProject,
                totalLoadPct: wl?.loadPct ?? 0,
                availabilityStatus:
                  (wl?.loadPct ?? 0) > 100
                    ? 'OVERLOADED'
                    : (wl?.loadPct ?? 0) === 100
                      ? 'BUSY'
                      : 'AVAILABLE',
              };
            });

            return {
              id: project.id,
              name: project.name,
              status: project.status,
              domain: project.domain ?? null,
              startDate: project.startDate
                ? project.startDate.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })
                : null,
              endDate: project.endDate ? project.endDate.toISOString().split('T')[0] : null,
              billingType: project.billingType,
              pm: project.projectManager
                ? { name: project.projectManager.realName ?? project.projectManager.username }
                : null,
              teamSize: teamMembers.length,
              totalTeamHoursThisMonth: teamMembers.reduce((sum, m) => sum + m.hoursOnProject, 0),
              avgTeamLoadPct: teamMembers.length
                ? Math.round(
                    teamMembers.reduce((sum, m) => sum + m.totalLoadPct, 0) / teamMembers.length
                  )
                : 0,
              teamMembers,
            };
          });

          return {
            found: result,
            period: { year: y, month: m },
            summary: {
              totalProjects: result.length,
              totalTeamMembers: [...new Set(result.flatMap(p => p.teamMembers.map(m => m.id)))]
                .length,
            },
          };
        } catch (error) {
          console.error('getProjects error:', error);
          return { status: 'error', code: 'DB_ERROR' };
        }
      },
    }),
  };
}
