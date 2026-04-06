import { tool } from 'ai';
import { z } from 'zod';
import { PrismaService, UserWorkFormat } from '@time-tracking-app/database';
import { WorkloadAggregator } from '../../workload/workload.aggregator';
import { ScoringService } from '../scoring/scoring.service';
import { ScoringResult } from '../scoring/scoring.types';
import {
  FULL_TIME_NORM,
  parseTechnologyInput,
  parseTechnologies,
  resolvePeriod,
  sanitizeToolInput,
  employeeBaseSelect,
  employeeName,
} from './chat-tools.helpers';

// ─────────────────────────────────────────────────────────────────────────────

export function buildChatTools(
  prisma: PrismaService,
  aggregator: WorkloadAggregator,
  scoring: ScoringService
) {
  return {
    // ═══════════════════════════════════════════════════════════════════════════
    // getEmployees
    // ═══════════════════════════════════════════════════════════════════════════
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

    // ═══════════════════════════════════════════════════════════════════════════
    // getWorkload
    // ═══════════════════════════════════════════════════════════════════════════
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
            'Year to query. Do NOT guess — only pass if the user explicitly says a year. Omit to default to current year.'
          ),
        month: z
          .number()
          .min(1)
          .max(12)
          .optional()
          .describe(
            'Month number 1-12. Only pass if the user explicitly mentions a month. Omit to default to current month.'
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

    // ═══════════════════════════════════════════════════════════════════════════
    // getProjects
    // ═══════════════════════════════════════════════════════════════════════════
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
            'Year to query. Do NOT guess — only pass if the user explicitly says a year. Omit to default to current year.'
          ),
        month: z
          .number()
          .min(1)
          .max(12)
          .optional()
          .describe(
            'Month number 1-12. Only pass if the user explicitly mentions a month. Omit to default to current month.'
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

          // Fallback: try as domain if name search found nothing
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

    // ═══════════════════════════════════════════════════════════════════════════
    // scoreCandidates
    // ═══════════════════════════════════════════════════════════════════════════
    scoreCandidates: tool({
      description:
        'Scores and ranks employees for a specific role, project, or task. ' +
        'Returns structured JSON with numerical scores per criterion ' +
        '(skillsMatch, availability, domainExperience, riskLevel) and a weighted totalScore. ' +
        'Use when the user asks to "find the best candidate", "rank developers", ' +
        '"score candidates", "who is the best fit", or any comparative/ranking query. ' +
        'Do NOT use for simple listing — only for scoring/ranking.',

      inputSchema: z.object({
        requiredSkills: z
          .array(z.string())
          .optional()
          .describe('Skills needed. E.g. ["React", "TypeScript", "Node.js"]'),
        domain: z.string().optional().describe('Project domain, e.g. "FoodTech", "FinTech".'),
        projectName: z.string().optional().describe('Target project name if specified.'),
        technology: z.string().optional().describe('Technology filter to narrow candidates.'),
        technologyType: z
          .enum(['BACKEND', 'FRONTEND', 'DESIGN', 'AI'])
          .optional()
          .describe('Technology category filter.'),
        prioritizeAvailability: z
          .boolean()
          .optional()
          .describe('true when user emphasizes availability over other factors.'),
        topN: z.number().optional().describe('Return only top N candidates. Default: 10.'),
      }),

      execute: async ({
        requiredSkills: rawSkills,
        domain: rawDomain,
        projectName: rawProjectName,
        technology: rawTechnology,
        technologyType: rawTechType,
        prioritizeAvailability: rawPrioritize,
        topN: rawTopN,
      }) => {
        try {
          // ── 0. Sanitize inputs ─────────────────────────────────────
          let skills = (rawSkills ?? []).filter(s => s.trim().length > 0);
          let resolvedDomain = rawDomain?.trim() || null;
          let resolvedProjectName = rawProjectName?.trim() || null;
          const technology = rawTechnology?.trim() || undefined;
          const prioritizeAvailability = rawPrioritize === true;
          const topN = rawTopN && rawTopN > 1 ? rawTopN : undefined;

          // Strip technologyType when domain/project/skills are present
          const technologyType =
            (resolvedDomain || resolvedProjectName || skills.length > 0) && !technology
              ? undefined
              : rawTechType || undefined;

          // ── 1. Resolve skills & domain from project name ───────────
          if (resolvedProjectName && skills.length === 0) {
            const project = await prisma.project.findFirst({
              where: {
                OR: resolvedProjectName.split(/\s+/).map(word => ({
                  name: { contains: word, mode: 'insensitive' as const },
                })),
              },
              include: {
                users: {
                  where: { status: 'ACTIVE' },
                  include: {
                    user: {
                      select: {
                        technologies: {
                          select: { technology: { select: { name: true } } },
                          orderBy: { rating: 'desc' },
                          take: 5,
                        },
                      },
                    },
                  },
                },
              },
            });

            if (project) {
              resolvedDomain = resolvedDomain || project.domain || null;
              resolvedProjectName = project.name;

              if (skills.length === 0) {
                const teamSkills = project.users.flatMap(u =>
                  u.user.technologies.map(t => t.technology.name)
                );
                const freq: Record<string, number> = {};
                teamSkills.forEach(s => {
                  freq[s] = (freq[s] || 0) + 1;
                });
                skills = Object.entries(freq)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 5)
                  .map(([name]) => name);
              }
            }
          }

          // ── 2. Determine weights ──────────────────────────────────
          const { weights, explanation: weightsExplanation } = scoring.determineWeights({
            hasProject: !!resolvedProjectName,
            hasDomain: !!resolvedDomain,
            prioritizeAvailability,
          });

          // ── 3. Resolve tech filters ───────────────────────────────
          const { tech, techType } = parseTechnologyInput(technology);
          const effectiveTechType = technologyType || techType || undefined;

          // ── 4. Extract skills from domain projects if needed ──────
          if (resolvedDomain && skills.length === 0 && !tech && !effectiveTechType) {
            const domainProjects = await prisma.project.findMany({
              where: { domain: { equals: resolvedDomain, mode: 'insensitive' } },
              include: {
                users: {
                  where: { status: 'ACTIVE' },
                  include: {
                    user: {
                      select: {
                        technologies: {
                          select: { technology: { select: { name: true } } },
                          orderBy: { rating: 'desc' },
                          take: 5,
                        },
                      },
                    },
                  },
                },
              },
            });

            if (domainProjects.length > 0) {
              const teamSkills = domainProjects.flatMap(p =>
                p.users.flatMap(u => u.user.technologies.map(t => t.technology.name))
              );
              const freq: Record<string, number> = {};
              teamSkills.forEach(s => {
                freq[s] = (freq[s] || 0) + 1;
              });
              skills = Object.entries(freq)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([name]) => name);
            }
          }

          // ── 5. Find candidate employees ───────────────────────────
          const employees = await prisma.user.findMany({
            where: {
              status: 'ACTIVE',
              ...(tech && {
                technologies: {
                  some: { technology: { name: { equals: tech, mode: 'insensitive' } } },
                },
              }),
              ...(effectiveTechType && {
                technologies: { some: { technology: { type: effectiveTechType } } },
              }),
            },
            select: {
              ...employeeBaseSelect,
              technologies: {
                select: { rating: true, technology: { select: { name: true, type: true } } },
                orderBy: { rating: 'desc' },
                take: 10,
              },
              projects: {
                select: {
                  status: true,
                  position: true,
                  project: {
                    select: {
                      id: true,
                      name: true,
                      domain: true,
                      status: true,
                      projectManager: { select: { realName: true } },
                    },
                  },
                },
              },
            },
          });

          if (employees.length === 0) {
            // Fallback: broaden search without tech filters, score all employees
            const fallbackEmployees = await prisma.user.findMany({
              where: { status: 'ACTIVE' },
              select: {
                ...employeeBaseSelect,
                technologies: {
                  select: { rating: true, technology: { select: { name: true, type: true } } },
                  orderBy: { rating: 'desc' },
                  take: 10,
                },
                projects: {
                  select: {
                    status: true,
                    position: true,
                    project: {
                      select: {
                        id: true,
                        name: true,
                        domain: true,
                        status: true,
                        projectManager: { select: { realName: true } },
                      },
                    },
                  },
                },
              },
            });

            if (fallbackEmployees.length === 0) {
              return {
                scoring: {
                  query: `Score candidates${resolvedProjectName ? ` for ${resolvedProjectName}` : ''}`,
                  weightsUsed: weights,
                  weightsExplanation,
                  candidates: [],
                  noCandidatesMessage: 'No active employees found in the system.',
                } satisfies ScoringResult,
              };
            }

            const fbWorkFormatMap = Object.fromEntries(
              fallbackEmployees.map(e => [e.id, e.workFormat])
            );
            const fbWorkloadMap = await aggregator.compute(
              fallbackEmployees.map(e => e.id),
              fbWorkFormatMap
            );

            const fbData = fallbackEmployees.map(emp => {
              const wl = fbWorkloadMap[emp.id];
              const hasWorkloadData = wl !== undefined && (wl.totalLogged > 0 || wl.ptoHours > 0);
              return {
                id: emp.id,
                name: employeeName(emp),
                position: emp.position,
                workFormat: emp.workFormat,
                skills: emp.technologies.map(t => t.technology.name),
                hasWorkloadData,
                activeProjects: emp.projects
                  .filter(p => p.status === 'ACTIVE')
                  .map(p => ({
                    name: p.project.name,
                    domain: p.project.domain ?? null,
                    position: p.position,
                    pm: p.project.projectManager?.realName ?? null,
                  })),
                pastProjects: emp.projects
                  .filter(p => p.status !== 'ACTIVE')
                  .map(p => ({ name: p.project.name, domain: p.project.domain ?? null })),
                employedTime: {
                  loadPct: wl?.loadPct ?? 0,
                  totalLogged: wl?.totalLogged ?? 0,
                  norm: wl?.norm ?? FULL_TIME_NORM,
                  overtimeHours: wl?.overtimeHours ?? 0,
                  ptoHours: wl?.ptoHours ?? 0,
                  untrackedHours: wl?.untrackedHours ?? 0,
                  billableHours: wl?.billableHours ?? 0,
                  nonBillableHours: wl?.nonBillableHours ?? 0,
                  untrackedPct: wl?.untrackedPct ?? 0,
                },
                perProject: wl?.perProject ?? [],
              };
            });

            let fbCandidates = scoring.scoreEmployees(
              fbData,
              { requiredSkills: skills, domain: resolvedDomain, projectName: resolvedProjectName },
              weights
            );
            fbCandidates = fbCandidates.slice(0, 10);

            const queryDesc = [
              resolvedProjectName ? `for project "${resolvedProjectName}"` : '',
              resolvedDomain ? `in ${resolvedDomain} domain` : '',
              skills.length > 0 ? `requiring ${skills.join(', ')}` : '',
            ]
              .filter(Boolean)
              .join(' ');

            return {
              scoring: {
                query: `Score candidates ${queryDesc}`.trim(),
                weightsUsed: weights,
                weightsExplanation,
                candidates: fbCandidates,
                totalEvaluated: fbData.length,
                noCandidatesMessage:
                  `No employees matched the technology filter. ` +
                  `Showing ${fbCandidates.length} closest alternatives from all employees.`,
              } satisfies ScoringResult,
            };
          }

          // ── 6. Compute workload ───────────────────────────────────
          const workFormatMap = Object.fromEntries(employees.map(e => [e.id, e.workFormat]));
          const workloadMap = await aggregator.compute(
            employees.map(e => e.id),
            workFormatMap
          );

          // ── 7. Build scoring input ────────────────────────────────
          const employeeData = employees.map(emp => {
            const wl = workloadMap[emp.id];
            const hasWorkloadData = wl !== undefined && (wl.totalLogged > 0 || wl.ptoHours > 0);
            return {
              id: emp.id,
              name: employeeName(emp),
              position: emp.position,
              workFormat: emp.workFormat,
              skills: emp.technologies.map(t => t.technology.name),
              hasWorkloadData,
              activeProjects: emp.projects
                .filter(p => p.status === 'ACTIVE')
                .map(p => ({
                  name: p.project.name,
                  domain: p.project.domain ?? null,
                  position: p.position,
                  pm: p.project.projectManager?.realName ?? null,
                })),
              pastProjects: emp.projects
                .filter(p => p.status !== 'ACTIVE')
                .map(p => ({
                  name: p.project.name,
                  domain: p.project.domain ?? null,
                })),
              employedTime: {
                loadPct: wl?.loadPct ?? 0,
                totalLogged: wl?.totalLogged ?? 0,
                norm: wl?.norm ?? FULL_TIME_NORM,
                overtimeHours: wl?.overtimeHours ?? 0,
                ptoHours: wl?.ptoHours ?? 0,
                untrackedHours: wl?.untrackedHours ?? 0,
                billableHours: wl?.billableHours ?? 0,
                nonBillableHours: wl?.nonBillableHours ?? 0,
                untrackedPct: wl?.untrackedPct ?? 0,
              },
              perProject: wl?.perProject ?? [],
            };
          });

          // ── 8. Score & rank ───────────────────────────────────────
          let candidates = scoring.scoreEmployees(
            employeeData,
            {
              requiredSkills: skills,
              domain: resolvedDomain,
              projectName: resolvedProjectName,
            },
            weights
          );

          const limit = topN && topN > 1 ? topN : 10;
          candidates = candidates.slice(0, limit);

          const lightCandidates = candidates.map(c => ({
            name: c.name,
            position: c.position,
            workFormat: c.workFormat,
            totalScore: c.totalScore,
            criteria: c.criteria,
            skills: c.skills,
            matchedSkills: c.matchedSkills,
            missingSkills: c.missingSkills,
            loadPct: c.loadPct,
            activeProjects: c.activeProjects,
          }));

          const allZeroSkills =
            skills.length > 0 && candidates.every(c => c.criteria.skillsMatch.score === 0);

          const queryDesc = [
            resolvedProjectName ? `for project "${resolvedProjectName}"` : '',
            resolvedDomain ? `in ${resolvedDomain} domain` : '',
            skills.length > 0 ? `requiring ${skills.join(', ')}` : '',
          ]
            .filter(Boolean)
            .join(' ');

          return {
            scoring: {
              query: `Score candidates ${queryDesc}`.trim(),
              weightsUsed: weights,
              weightsExplanation,
              candidates: lightCandidates,
              totalEvaluated: employeeData.length,
              ...(allZeroSkills && {
                noCandidatesMessage:
                  `No employees have the required skills (${skills.join(', ')}). ` +
                  `Showing ${candidates.length} closest alternatives ranked by availability and risk.`,
              }),
            },
          };
        } catch (error) {
          console.error('[scoreCandidates] error:', error);
          return { status: 'error', code: 'DB_ERROR' };
        }
      },
    }),
  };
}
