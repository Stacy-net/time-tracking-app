import { Injectable } from '@nestjs/common';

export interface ValidationResult {
  isValid: boolean;
  correctedResponse: string | null;
  issues: string[];
  corrections: ValidationCorrection[];
}

export interface ValidationCorrection {
  type: 'EXCLUDE' | 'WARNING' | 'COUNT_FIX';
  employeeName?: string;
  reason: string;
  detail?: string;
}

interface EmployedTime {
  loadPct?: number;
  billablePct?: number;
  nonBillablePct?: number;
  untrackedPct?: number;
  untrackedHours?: number;
  overtimeHours?: number;
  ptoHours?: number;
  norm?: number;
  totalLogged?: number;
}

interface ToolEmployee {
  name?: string;
  employedTime?: EmployedTime;
  skills?: string[];
  skillsLabel?: string;
  workFormat?: string;
  position?: string;
}

const SKILL_KEYWORDS: Record<string, string[]> = {
  backend: [
    'node.js',
    'nodejs',
    'nestjs',
    'nest.js',
    'express',
    'fastify',
    'django',
    'flask',
    'spring',
  ],
  frontend: ['react', 'next.js', 'nextjs', 'angular', 'vue', 'svelte'],
  design: ['figma', 'sketch', 'adobe xd', 'photoshop', 'illustrator'],
  ai: ['chatgpt', 'openai', 'tensorflow', 'pytorch', 'ml'],
};

function hasSkillForCategory(skills: string[], category: string): boolean {
  const normalized = skills.map(s => s.toLowerCase());
  const keywords = SKILL_KEYWORDS[category];
  if (keywords) {
    return normalized.some(s => keywords.some(k => s.includes(k)));
  }
  return normalized.some(s => s.includes(category));
}

function detectSkillCategory(query: string): string | null {
  const q = query.toLowerCase();
  if (q.includes('backend')) return 'backend';
  if (q.includes('frontend')) return 'frontend';
  if (q.includes('design')) return 'design';
  if (/\bai\b/.test(q)) return 'ai';
  const techMatch = q.match(/\b(react|node\.?js|nestjs|next\.?js|angular|vue|figma)\b/);
  return techMatch ? techMatch[1].toLowerCase() : null;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getEmployeeBlock(response: string, name: string): string {
  const regex = new RegExp(`(${escapeRegex(name)}[\\s\\S]*?)(?=👤|⚠️|👥|✅ \\*\\*Self|$)`, 'i');
  return response.match(regex)?.[1] ?? '';
}

function countCards(response: string): number {
  return (response.match(/👤\s/g) || []).length;
}

@Injectable()
export class ResponseValidator {
  async validate(
    toolResults: Record<string, unknown>[],
    aiResponse: string,
    userQuery: string
  ): Promise<ValidationResult> {
    const employees = this.extractEmployees(toolResults);
    if (employees.length === 0) {
      return { isValid: true, correctedResponse: null, issues: [], corrections: [] };
    }

    const employeeMap = new Map(employees.filter(e => e.name).map(e => [e.name!.toLowerCase(), e]));

    const issues = [
      ...this.checkNames(aiResponse, employeeMap),
      ...this.checkNumbers(aiResponse, employeeMap),
      ...this.checkAvailability(aiResponse, userQuery, employeeMap),
      ...this.checkSkills(aiResponse, userQuery, employeeMap),
      ...this.checkCounts(aiResponse),
      ...this.checkWarnings(aiResponse, employeeMap),
    ];

    if (issues.length === 0) {
      return { isValid: true, correctedResponse: null, issues: [], corrections: [] };
    }

    console.log('[RuleValidator] Issues found:', issues);

    const corrections = this.buildCorrections(issues);
    const corrected = this.applyCorrections(aiResponse, issues, corrections);

    return { isValid: false, correctedResponse: corrected, issues, corrections };
  }

  private checkNames(response: string, map: Map<string, ToolEmployee>): string[] {
    const issues: string[] = [];
    const cardNames = response.matchAll(/👤\s*\*{0,2}(.+?)\*{0,2}\s*—/g);
    for (const m of cardNames) {
      const name = m[1].trim();
      if (!map.has(name.toLowerCase())) {
        issues.push(`INVENTED_NAME: "${name}" not found in tool data`);
      }
    }
    return issues;
  }

  private checkNumbers(response: string, map: Map<string, ToolEmployee>): string[] {
    const issues: string[] = [];
    for (const [, emp] of map) {
      if (!emp.name || emp.employedTime?.loadPct === undefined) continue;
      if (!response.includes(emp.name)) continue;
      const block = getEmployeeBlock(response, emp.name);
      const match = block.match(/Load:\s*(\d+)%/i);
      if (match && parseInt(match[1], 10) !== emp.employedTime.loadPct) {
        issues.push(
          `WRONG_NUMBER: ${emp.name} loadPct is ${emp.employedTime.loadPct}% in data but ${match[1]}% in response`
        );
      }
    }
    return issues;
  }

  private checkAvailability(
    response: string,
    query: string,
    map: Map<string, ToolEmployee>
  ): string[] {
    if (!/available|free|who can/i.test(query)) return [];
    const issues: string[] = [];
    for (const [, emp] of map) {
      if (!emp.name || !emp.employedTime) continue;
      const load = emp.employedTime.loadPct ?? 0;
      if (load >= 100 && /✅\s*Available/i.test(getEmployeeBlock(response, emp.name))) {
        issues.push(`WRONG_AVAILABILITY: ${emp.name} has loadPct ${load}% but listed as Available`);
      }
    }
    return issues;
  }

  private checkSkills(response: string, query: string, map: Map<string, ToolEmployee>): string[] {
    const category = detectSkillCategory(query);
    if (!category) return [];
    const issues: string[] = [];
    for (const [, emp] of map) {
      if (!emp.name || !emp.skills) continue;
      const block = getEmployeeBlock(response, emp.name);
      const isIncluded = block && /✅\s*Available|→\s*Include/i.test(block);
      if (isIncluded && !hasSkillForCategory(emp.skills, category)) {
        issues.push(
          `MISSING_SKILL: ${emp.name} lacks ${category} skills (has: ${emp.skills.join(', ')}) but included in results`
        );
      }
    }
    return issues;
  }

  private checkCounts(response: string): string[] {
    const match = response.match(/(\d+)\s*available\s*out\s*of\s*(\d+)\s*total/i);
    if (!match) return [];
    const stated = parseInt(match[1], 10);
    const actual = countCards(response);
    return stated !== actual
      ? [`WRONG_COUNT: States "${stated} available" but shows ${actual} employee cards`]
      : [];
  }

  private checkWarnings(response: string, map: Map<string, ToolEmployee>): string[] {
    const issues: string[] = [];
    for (const [, emp] of map) {
      if (!emp.name || !emp.employedTime || !response.includes(emp.name)) continue;

      const {
        overtimeHours = 0,
        loadPct = 0,
        ptoHours = 0,
        untrackedPct = 0,
        untrackedHours = 0,
      } = emp.employedTime;

      if (overtimeHours > 0 && loadPct > 100) {
        const hasWarning = response.includes('overloaded') || response.includes('overtime');
        if (!hasWarning) {
          issues.push(`MISSING_WARNING: ${emp.name} has ${overtimeHours}h overtime but no warning`);
        }
      }

      if (loadPct >= 90 && loadPct < 100) {
        const hasWarning =
          response.includes('nearly at full capacity') || response.includes('near capacity');
        if (!hasWarning) {
          issues.push(
            `MISSING_WARNING: ${emp.name} is at ${loadPct}% (near capacity) but no warning`
          );
        }
      }

      if (ptoHours > 0 && !response.includes(`${ptoHours}h PTO`)) {
        issues.push(`MISSING_WARNING: ${emp.name} has ${ptoHours}h PTO but no PTO warning`);
      }

      if (untrackedPct >= 10 && untrackedPct < 100 && loadPct > 0) {
        const hasWarning = response.toLowerCase().includes('untracked');
        if (!hasWarning) {
          issues.push(
            `MISSING_WARNING: ${emp.name} has ${untrackedPct}% untracked time (${Math.round(untrackedHours)}h)`
          );
        }
      }

      if (emp.workFormat === 'PART_TIME') {
        const hasCard = new RegExp(`👤\\s*\\*{0,2}${escapeRegex(emp.name)}\\*{0,2}`, 'i').test(
          response
        );
        if (!hasCard) continue;

        const block = getEmployeeBlock(response, emp.name);
        const hasPartTimeNote =
          /part[- ]?time/i.test(block) ||
          /reduced (norm|hours)/i.test(block) ||
          /norm:\s*\d+h/i.test(block);
        if (!hasPartTimeNote) {
          const norm = emp.employedTime.norm ?? 0;
          issues.push(
            `MISSING_WARNING: ${emp.name} is PART_TIME (norm ${norm}h) but no part-time note`
          );
        }
      }
    }
    return issues;
  }

  private buildCorrections(issues: string[]): ValidationCorrection[] {
    const corrections: ValidationCorrection[] = [];

    for (const issue of issues) {
      let match: RegExpMatchArray | null;

      match = issue.match(/MISSING_SKILL:\s*(.+?)\s*lacks\s*(.+?)\s*skills/);
      if (match) {
        corrections.push({
          type: 'EXCLUDE',
          employeeName: match[1],
          reason: `Lacks required ${match[2]} skills`,
        });
        continue;
      }

      match = issue.match(/WRONG_AVAILABILITY:\s*(.+?)\s*has\s*loadPct\s*(\d+)%/);
      if (match) {
        corrections.push({
          type: 'EXCLUDE',
          employeeName: match[1],
          reason: `loadPct ${match[2]}% — not available`,
        });
        continue;
      }

      match = issue.match(/MISSING_WARNING:\s*(.+?)\s*has\s*(\d+)h\s*overtime/);
      if (match) {
        corrections.push({
          type: 'WARNING',
          employeeName: match[1],
          reason: `Overloaded with ${match[2]}h overtime`,
          detail: `🔥 **${match[1]}** is overloaded with ${match[2]}h overtime. Consider rebalancing workload.`,
        });
        continue;
      }

      match = issue.match(/MISSING_WARNING:\s*(.+?)\s*is at\s*(\d+)%.*near capacity/);
      if (match) {
        corrections.push({
          type: 'WARNING',
          employeeName: match[1],
          reason: `At ${match[2]}% — near capacity`,
          detail: `⚠️ **${match[1]}** is at ${match[2]}% — nearly at full capacity. Limited availability remaining.`,
        });
        continue;
      }

      match = issue.match(/MISSING_WARNING:\s*(.+?)\s*has\s*(\d+)%\s*untracked time\s*\((\d+)h\)/);
      if (match) {
        corrections.push({
          type: 'WARNING',
          employeeName: match[1],
          reason: `${match[2]}% untracked time (${match[3]}h)`,
          detail: `📊 **${match[1]}** has ${match[2]}% untracked time (${match[3]}h). Actual workload may be higher.`,
        });
        continue;
      }

      match = issue.match(/MISSING_WARNING:\s*(.+?)\s*has\s*(\d+)h\s*PTO/);
      if (match) {
        corrections.push({
          type: 'WARNING',
          employeeName: match[1],
          reason: `${match[2]}h PTO this month`,
          detail: `🏖 **${match[1]}** has ${match[2]}h PTO this month, reducing effective availability.`,
        });
        continue;
      }

      match = issue.match(/MISSING_WARNING:\s*(.+?)\s*is PART_TIME\s*\(norm\s*(\d+)h\)/);
      if (match) {
        corrections.push({
          type: 'WARNING',
          employeeName: match[1],
          reason: `Part-time employee (norm ${match[2]}h)`,
          detail: `🕐 **${match[1]}** works part-time (norm: ${match[2]}h/month). Effective free hours are lower than full-time employees.`,
        });
        continue;
      }

      if (issue.startsWith('WRONG_COUNT')) {
        corrections.push({ type: 'COUNT_FIX', reason: issue });
      }
    }

    return corrections;
  }

  private applyCorrections(
    response: string,
    issues: string[],
    corrections: ValidationCorrection[]
  ): string {
    if (corrections.length === 0) return response;

    const sections: string[] = [];

    const exclusions = corrections.filter(c => c.type === 'EXCLUDE');
    if (exclusions.length > 0) {
      sections.push(
        '**Excluded by validator:**\n' +
          exclusions.map(c => `- ❌ **${c.employeeName}** — ${c.reason}`).join('\n')
      );
    }

    const warnings = corrections.filter(c => c.type === 'WARNING' && c.detail);
    if (warnings.length > 0) {
      sections.push('**Additional warnings:**\n' + warnings.map(c => `- ${c.detail}`).join('\n'));
    }

    const actualCards = countCards(response) - exclusions.length;
    const countFix = corrections.find(c => c.type === 'COUNT_FIX');
    if (countFix) {
      sections.push(`**Count corrected:** ${actualCards} available employees.`);
    }

    if (sections.length === 0) return response;

    const addendum = '\n\n---\n🔧 **Validator review**\n\n' + sections.join('\n\n');
    const cleaned = response.replace(/\n*---\n🔧 \*\*Validator review\*\*[\s\S]*$/s, '');
    return cleaned + addendum;
  }

  private extractEmployees(toolResults: Record<string, unknown>[]): ToolEmployee[] {
    const all: ToolEmployee[] = [];
    for (const result of toolResults) {
      const data = (result as Record<string, unknown>).data ?? result;
      const record = data as Record<string, unknown>;
      if (Array.isArray(record.found)) {
        all.push(...(record.found as ToolEmployee[]));
      }
    }
    return all;
  }
}
