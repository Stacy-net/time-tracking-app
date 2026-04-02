import { tool } from 'ai';
import { z } from 'zod';
import { PrismaService, UserWorkFormat } from '@time-tracking-app/database';
import { WorkloadAggregator } from '../workload.aggregator';
import {
  FULL_TIME_NORM,
  parseTechnologyInput,
  parseTechnologies,
  resolvePeriod,
  sanitizeToolInput,
  employeeBaseSelect,
  employeeName,
} from './chat-tools.helpers';

export function buildChatTools(prisma: PrismaService, aggregator: WorkloadAggregator) {
  return {
    getEmployees: tool({
      description:
        'Retrieves employees with their skills, active projects and workload. ' +
        'Use for skill/category/all-employee queries WITHOUT availability or overload filtering. ' +
        'If the user asks for available or overloaded employees, use getWorkload instead.',

      inputSchema: z.object({
        technology: z
          .string()
          .optional()
          .describe(
            'Technology name(s). For multiple skills use comma-separated values, e.g. "React, Node.js".'
          ),
      }),

      execute: async ({ technology }) => {
        try {
          const techs = parseTechnologies(technology);
          const { tech: singleTech } = parseTechnologyInput(techs[0]);

          const techWhereClause =
            techs.length > 1
              ? {
                  AND: techs.map(t => ({
                    technologies: {
                      some: { technology: { name: { equals: t, mode: 'insensitive' as const } } },
                    },
                  })),
                }
              : singleTech
                ? {
                    technologies: {
                      some: {
                        technology: { name: { equals: singleTech, mode: 'insensitive' as const } },
                      },
                    },
                  }
                : {};

          const employees = await prisma.user.findMany({
            where: {
              status: 'ACTIVE',
              ...techWhereClause,
            },
            select: {
              ...employeeBaseSelect,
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

          const searchLabel = techs.length > 0 ? techs.join(', ') : singleTech;

          if (employees.length === 0 && searchLabel) {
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
              notFoundMessage: `No employees found with "${searchLabel}" skill(s).`,
              suggestions: similar.map(s => ({
                name: s.realName ?? 'Unknown',
                skills: s.technologies.map(t => t.technology.name),
              })),
            };
          }

          const workFormatMap = Object.fromEntries(employees.map(e => [e.id, e.workFormat]));
          const workloadMap = await aggregator.compute(
            employees.map(e => e.id),
            workFormatMap
          );

          return {
            found: employees.map(emp => {
              const wl = workloadMap[emp.id];
              const skills = emp.technologies.map(t => t.technology.name);

              return {
                id: emp.id,
                name: employeeName(emp),
                position: emp.position,
                workFormat: emp.workFormat,
                skillsLabel: skills.length ? skills.join(', ') : 'No skills listed',
                skills,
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
          console.error('[getEmployees] error:', error);
          return { status: 'error', code: 'DB_ERROR' };
        }
      },
    }),

    getWorkload: tool({
      description:
        'Retrieves workload for employees for a given month. ' +
        'Use for: available/free employees, overloaded/overtime employees, part-time load, ' +
        'and combined filters (skill + availability, domain + availability). ' +
        'Defaults to current month if year/month not specified.',

      inputSchema: z.object({
        availableOnly: z.boolean().optional().describe('true only for available/free queries.'),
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
          .describe(
            'Technology name(s), comma-separated for multiple (e.g. "React, Node.js"). Only when explicitly stated.'
          ),
        projectDomain: z
          .string()
          .optional()
          .describe('Project domain only when explicitly stated.'),
        year: z
          .number()
          .optional()
          .describe(
            'Year to query. Do NOT guess — only pass if the user explicitly says a year like "2024" or "2025". Omit to default to current year.'
          ),
        month: z
          .number()
          .min(1)
          .max(12)
          .optional()
          .describe(
            'Month number 1-12. Only pass if the user explicitly mentions a month name or number. Omit to default to current month.'
          ),
      }),

      execute: async ({
        availableOnly,
        overloadedOnly,
        workFormat,
        technology,
        projectDomain,
        year,
        month,
      }) => {
        try {
          const clean = sanitizeToolInput({
            year,
            month,
            technology,
            projectDomain,
            workFormat,
            availableOnly,
            overloadedOnly,
          });

          const { resolvedYear, resolvedMonth, monthStart, nextMonthStart } = resolvePeriod(
            clean.year,
            clean.month
          );

          const techs = parseTechnologies(clean.technology);
          const { tech: singleTech, techType } = parseTechnologyInput(techs[0]);

          const domain = clean.projectDomain;
          const filterAvailable = clean.availableOnly;
          const filterOverloaded = clean.overloadedOnly;
          const rawWorkFormat = clean.workFormat as UserWorkFormat | undefined;

          const isPlainLoadQuery = filterAvailable || filterOverloaded;

          const queryWorkFormat = isPlainLoadQuery ? undefined : rawWorkFormat;
          const queryTechType = techType;

          const techWhereClause =
            techs.length > 1
              ? {
                  AND: techs.map(t => ({
                    technologies: {
                      some: { technology: { name: { equals: t, mode: 'insensitive' as const } } },
                    },
                  })),
                }
              : singleTech
                ? {
                    technologies: {
                      some: {
                        technology: {
                          name: { equals: singleTech, mode: 'insensitive' as const },
                        },
                      },
                    },
                  }
                : {};

          const employees = await prisma.user.findMany({
            where: {
              status: 'ACTIVE',
              ...(queryWorkFormat && { workFormat: queryWorkFormat }),
              ...techWhereClause,
              ...(queryTechType && {
                technologies: { some: { technology: { type: queryTechType } } },
              }),
              ...(domain && {
                projects: {
                  some: {
                    status: 'ACTIVE',
                    project: { domain: { equals: domain, mode: 'insensitive' } },
                  },
                },
              }),
            },
            select: {
              ...employeeBaseSelect,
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
              period: { year: resolvedYear, month: resolvedMonth },
              summary: {
                totalFound: 0,
                totalBeforeFilter: 0,
                availableCount: 0,
                overloadedCount: 0,
                avgLoadPct: 0,
              },
            };
          }

          const allIds = employees.map(e => e.id);
          const workFormatMap = Object.fromEntries(employees.map(e => [e.id, e.workFormat]));
          let idsToCompute = allIds;
          const totalBeforeFilter = allIds.length;

          if (filterAvailable || filterOverloaded) {
            const filterType = filterAvailable ? 'available' : 'overloaded';
            idsToCompute = await aggregator.preFilterByLoad(
              allIds,
              workFormatMap,
              monthStart,
              nextMonthStart,
              filterType
            );
          }

          const workFormatMapFiltered = Object.fromEntries(
            idsToCompute.map(id => [id, workFormatMap[id]])
          );
          const workloadMap = await aggregator.computeForPeriod(
            idsToCompute,
            workFormatMapFiltered,
            monthStart,
            nextMonthStart
          );

          let results = employees
            .filter(emp => idsToCompute.includes(emp.id))
            .map(emp => {
              const wl = workloadMap[emp.id];
              const skills = emp.technologies.map(t => t.technology.name);

              const perProject =
                domain && wl?.perProject
                  ? wl.perProject.filter(
                      p => p.projectDomain?.toLowerCase() === domain.toLowerCase()
                    )
                  : (wl?.perProject ?? []);

              return {
                id: emp.id,
                name: employeeName(emp),
                position: emp.position,
                workFormat: emp.workFormat,
                skillsLabel: skills.length ? skills.join(', ') : 'No skills listed',
                skills,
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
                  hours: Math.round(p.hours * 100) / 100,
                  billingType: p.billingType,
                  pm: p.pm,
                })),
              };
            });

          if (filterAvailable) results = results.filter(r => r.employedTime.loadPct < 100);
          if (filterOverloaded) results = results.filter(r => r.employedTime.loadPct > 100);

          results.sort((a, b) =>
            filterOverloaded
              ? b.employedTime.loadPct - a.employedTime.loadPct
              : a.employedTime.loadPct - b.employedTime.loadPct
          );

          return {
            found: results,
            period: { year: resolvedYear, month: resolvedMonth },
            summary: {
              totalFound: results.length,
              totalBeforeFilter,
              availableCount: results.filter(r => r.employedTime.loadPct < 100).length,
              overloadedCount: results.filter(r => r.employedTime.loadPct > 100).length,
              avgLoadPct: results.length
                ? Math.round(
                    results.reduce((s, r) => s + r.employedTime.loadPct, 0) / results.length
                  )
                : 0,
            },
          };
        } catch (error) {
          console.error('[getWorkload] error:', error);
          return { status: 'error', code: 'DB_ERROR' };
        }
      },
    }),

    getProjects: tool({
      description:
        'Retrieves projects with team members and hours logged per member. ' +
        'Use for: project team lookup, projects by PM, projects by domain. ' +
        'Defaults to current month if year/month not specified.',

      inputSchema: z.object({
        projectName: z
          .string()
          .optional()
          .describe(
            'Partial or full project name (e.g. "Stiedemann"). ' +
              'If the term could be a domain like "FoodTech", "FinTech", "HealthCare" — use the domain field instead.'
          ),
        pmName: z.string().optional().describe('PM full or partial name.'),
        domain: z
          .string()
          .optional()
          .describe(
            'Project domain/industry like "FoodTech", "FinTech", "HealthCare", "E-commerce". ' +
              'Use this when the user asks about a category of projects, not a specific project name.'
          ),
        year: z
          .number()
          .optional()
          .describe(
            'Year to query. Do NOT guess — only pass if the user explicitly says a year like "2024" or "2025". Omit to default to current year.'
          ),
        month: z
          .number()
          .min(1)
          .max(12)
          .optional()
          .describe(
            'Month number 1-12. Only pass if the user explicitly mentions a month name or number. Omit to default to current month.'
          ),
      }),

      execute: async ({ projectName, pmName, domain, year, month }) => {
        try {
          const clean = sanitizeToolInput({ year, month });
          const { resolvedYear, resolvedMonth, monthStart, nextMonthStart } = resolvePeriod(
            clean.year,
            clean.month
          );

          const cleanName = projectName?.trim() || undefined;
          const cleanPm = pmName?.trim() || undefined;
          const cleanDomain = domain?.trim() || undefined;

          let projects = await prisma.project.findMany({
            where: {
              ...(cleanName && {
                OR: cleanName.split(/\s+/).map(word => ({
                  name: { contains: word, mode: 'insensitive' as const },
                })),
              }),
              ...(cleanDomain && { domain: { equals: cleanDomain, mode: 'insensitive' } }),
              ...(cleanPm && {
                projectManager: { realName: { contains: cleanPm, mode: 'insensitive' } },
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

          if (projects.length === 0 && cleanName && !cleanDomain) {
            projects = await prisma.project.findMany({
              where: {
                domain: { equals: cleanName, mode: 'insensitive' },
                ...(cleanPm && {
                  projectManager: { realName: { contains: cleanPm, mode: 'insensitive' } },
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
          }

          if (projects.length === 0) {
            return { found: [], message: 'No projects found matching the criteria.' };
          }

          const allUserIds = [...new Set(projects.flatMap(p => p.users.map(u => u.userId)))];
          const workFormatMap: Record<string, string> = {};
          for (const project of projects) {
            for (const u of project.users) {
              workFormatMap[u.userId] = u.user.workFormat;
            }
          }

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
              const loadPct = wl?.loadPct ?? 0;

              return {
                id: up.userId,
                name: employeeName(up.user),
                position: up.position,
                workFormat: up.user.workFormat,
                skills: up.user.technologies.map(t => t.technology.name),
                hoursOnProject,
                totalLoadPct: loadPct,
                availabilityStatus:
                  loadPct > 100 ? 'OVERLOADED' : loadPct === 100 ? 'BUSY' : 'AVAILABLE',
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
              totalTeamHoursThisMonth: teamMembers.reduce((s, m) => s + m.hoursOnProject, 0),
              avgTeamLoadPct: teamMembers.length
                ? Math.round(
                    teamMembers.reduce((s, m) => s + m.totalLoadPct, 0) / teamMembers.length
                  )
                : 0,
              teamMembers,
            };
          });

          return {
            found: result,
            period: { year: resolvedYear, month: resolvedMonth },
            summary: {
              totalProjects: result.length,
              totalTeamMembers: [...new Set(result.flatMap(p => p.teamMembers.map(m => m.id)))]
                .length,
            },
          };
        } catch (error) {
          console.error('[getProjects] error:', error);
          return { status: 'error', code: 'DB_ERROR' };
        }
      },
    }),
  };
}
