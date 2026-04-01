import { Injectable } from '@nestjs/common';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ValidationResult {
  isValid: boolean;
  correctedResponse: string | null;
  issues: string[];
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

// ─── Helpers ─────────────────────────────────────────────────────────────────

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

// ─── Validator ───────────────────────────────────────────────────────────────

@Injectable()
export class ResponseValidator {
  async validate(
    toolResults: Record<string, unknown>[],
    aiResponse: string,
    userQuery: string
  ): Promise<ValidationResult> {
    const employees = this.extractEmployees(toolResults);
    if (employees.length === 0) {
      return { isValid: true, correctedResponse: null, issues: [] };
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
      return { isValid: true, correctedResponse: null, issues: [] };
    }

    console.log('[RuleValidator] Issues found:', issues);

    const corrected = this.applyCorrections(aiResponse, issues);

    return { isValid: false, correctedResponse: corrected, issues };
  }

  // ─── Individual checks ─────────────────────────────────────────────────────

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

      // Overtime
      if (overtimeHours > 0 && loadPct > 100) {
        const hasWarning = response.includes('overloaded') || response.includes('overtime');
        if (!hasWarning) {
          issues.push(`MISSING_WARNING: ${emp.name} has ${overtimeHours}h overtime but no warning`);
        }
      }

      // Near capacity
      if (loadPct >= 90 && loadPct < 100) {
        const hasWarning =
          response.includes('nearly at full capacity') || response.includes('near capacity');
        if (!hasWarning) {
          issues.push(
            `MISSING_WARNING: ${emp.name} is at ${loadPct}% (near capacity) but no warning`
          );
        }
      }

      // PTO
      if (ptoHours > 0 && !response.includes(`${ptoHours}h PTO`)) {
        issues.push(`MISSING_WARNING: ${emp.name} has ${ptoHours}h PTO but no PTO warning`);
      }

      // Untracked — only if employee has some work logged and < 100% untracked
      if (untrackedPct >= 10 && untrackedPct < 100 && loadPct > 0) {
        const hasWarning = response.toLowerCase().includes('untracked');
        if (!hasWarning) {
          issues.push(
            `MISSING_WARNING: ${emp.name} has ${untrackedPct}% untracked time (${Math.round(untrackedHours)}h)`
          );
        }
      }
    }
    return issues;
  }

  // ─── Corrections ───────────────────────────────────────────────────────────

  private applyCorrections(response: string, issues: string[]): string {
    let corrected = response;
    const corrections: string[] = [];

    for (const issue of issues) {
      const match = issue.match(/MISSING_SKILL:\s*(.+?)\s*lacks/);
      if (match) {
        corrected = this.removeEmployeeCard(corrected, match[1]);
        corrected = this.markExcluded(corrected, match[1], 'no matching skills');
        corrections.push(`Removed ${match[1]} (lacks required skills)`);
      }
    }

    for (const issue of issues) {
      const match = issue.match(/WRONG_AVAILABILITY:\s*(.+?)\s*has/);
      if (match) {
        corrected = this.removeEmployeeCard(corrected, match[1]);
        corrected = this.markExcluded(corrected, match[1], 'loadPct >= 100%');
        corrections.push(`Removed ${match[1]} (not available)`);
      }
    }

    const finalCards = countCards(corrected);
    corrected = corrected.replace(/(\d+)\s*(available\s*out\s*of)/i, `${finalCards} $2`);
    if (issues.some(i => i.startsWith('WRONG_COUNT'))) {
      corrections.push(`Fixed available count to ${finalCards}`);
    }

    const warnings = this.buildMissingWarnings(issues);
    if (warnings.length > 0) {
      corrected = this.insertWarnings(corrected, warnings);
      corrections.push(`Added ${warnings.length} missing warning(s)`);
    }

    if (corrections.length > 0) {
      const note = `\n\n🔧 **Validator correction:** ${corrections.join('; ')}.`;
      corrected = corrected.includes('🔧 **Validator correction:')
        ? corrected.replace(/\n*🔧 \*\*Validator correction:.*$/s, note)
        : corrected + note;
    }

    return corrected;
  }

  private buildMissingWarnings(issues: string[]): string[] {
    const warnings: string[] = [];

    for (const issue of issues) {
      let match: RegExpMatchArray | null;

      match = issue.match(/MISSING_WARNING:\s*(.+?)\s*has\s*(\d+)h\s*overtime/);
      if (match) {
        warnings.push(
          `🔥 **${match[1]}** is overloaded with ${match[2]}h overtime. Consider rebalancing workload.`
        );
        continue;
      }

      match = issue.match(/MISSING_WARNING:\s*(.+?)\s*is at\s*(\d+)%.*near capacity/);
      if (match) {
        warnings.push(
          `⚠️ **${match[1]}** is at ${match[2]}% — nearly at full capacity. Limited availability remaining.`
        );
        continue;
      }

      match = issue.match(/MISSING_WARNING:\s*(.+?)\s*has\s*(\d+)%\s*untracked time\s*\((\d+)h\)/);
      if (match) {
        warnings.push(
          `📊 **${match[1]}** has ${match[2]}% untracked time (${match[3]}h). Actual workload may be higher.`
        );
        continue;
      }

      match = issue.match(/MISSING_WARNING:\s*(.+?)\s*has\s*(\d+)h\s*PTO/);
      if (match) {
        warnings.push(
          `🏖 **${match[1]}** has ${match[2]}h PTO this month, reducing effective availability.`
        );
      }
    }
    return warnings;
  }

  private insertWarnings(response: string, warnings: string[]): string {
    const summaryIdx = response.lastIndexOf('👥 Total:');
    if (summaryIdx === -1) return response;

    const hasSection = /⚠️\s*\*{0,2}Warnings\*{0,2}/i.test(response);
    const block = hasSection
      ? warnings.join('\n') + '\n\n'
      : `⚠️ **Warnings**\n\n${warnings.join('\n')}\n\n`;

    return response.slice(0, summaryIdx) + block + response.slice(summaryIdx);
  }

  private removeEmployeeCard(response: string, name: string): string {
    const regex = new RegExp(
      `\\n*👤\\s*\\*{0,2}${escapeRegex(name)}\\*{0,2}[\\s\\S]*?(?=\\n👤|\\n⚠️|\\n👥|\\n✅ \\*\\*Self|$)`,
      'i'
    );
    return response.replace(regex, '');
  }

  private markExcluded(response: string, name: string, reason: string): string {
    const regex = new RegExp(`(${escapeRegex(name)}[^\\n]*?)→\\s*Include`, 'i');
    return response.replace(regex, `$1→ **Exclude** (${reason})`);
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
