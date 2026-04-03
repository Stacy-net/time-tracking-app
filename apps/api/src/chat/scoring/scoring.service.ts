import { Injectable } from '@nestjs/common';
import {
  ScoringWeights,
  CriterionScore,
  CandidateScoring,
  ScoringEmployeeData,
  ScoringRequirements,
  WeightOptions,
} from './scoring.types';

const FULL_TIME_NORM = 160;

@Injectable()
export class ScoringService {
  determineWeights(options: WeightOptions): {
    weights: ScoringWeights;
    explanation: string;
  } {
    if (options.prioritizeAvailability && !options.hasDomain && !options.hasProject) {
      return {
        weights: {
          skillsMatch: 0.3,
          availability: 0.5,
          domainExperience: 0.0,
          riskLevel: 0.2,
        },
        explanation:
          'Availability-focused: no specific project/domain, availability weighted highest (50%).',
      };
    }

    if (!options.hasDomain && !options.hasProject) {
      return {
        weights: {
          skillsMatch: 0.45,
          availability: 0.35,
          domainExperience: 0.0,
          riskLevel: 0.2,
        },
        explanation:
          'No specific project/domain: domain experience weight redistributed to skills (45%) and availability (35%).',
      };
    }

    return {
      weights: {
        skillsMatch: 0.35,
        availability: 0.3,
        domainExperience: 0.2,
        riskLevel: 0.15,
      },
      explanation:
        'Standard weights: Skills 35%, Availability 30%, Domain Experience 20%, Risk 15%.',
    };
  }

  scoreEmployees(
    employees: ScoringEmployeeData[],
    requirements: ScoringRequirements,
    weights: ScoringWeights
  ): CandidateScoring[] {
    return employees
      .map(emp => this.scoreOne(emp, requirements, weights))
      .sort((a, b) => b.totalScore - a.totalScore);
  }

  private scoreOne(
    emp: ScoringEmployeeData,
    req: ScoringRequirements,
    weights: ScoringWeights
  ): CandidateScoring {
    const skillsMatch = this.calcSkillsMatch(emp.skills, req.requiredSkills);
    const availability = this.calcAvailability(emp);
    const domainExperience = this.calcDomainExperience(emp, req.domain);
    const riskLevel = this.calcRiskLevel(emp);

    const totalScore = Math.round(
      skillsMatch.score * weights.skillsMatch +
        availability.score * weights.availability +
        domainExperience.score * weights.domainExperience +
        riskLevel.score * weights.riskLevel
    );

    return {
      name: emp.name,
      position: emp.position,
      workFormat: emp.workFormat,
      totalScore,
      criteria: { skillsMatch, availability, domainExperience, riskLevel },
      weightsUsed: weights,
      skills: emp.skills,
      matchedSkills: skillsMatch.matched ?? [],
      missingSkills: skillsMatch.missing ?? [],
      loadPct: emp.employedTime.loadPct,
      activeProjects: emp.activeProjects.map(p => ({ name: p.name, domain: p.domain })),
    };
  }

  private calcSkillsMatch(employeeSkills: string[], requiredSkills: string[]): CriterionScore {
    if (requiredSkills.length === 0) {
      return { score: 100, explanation: 'No specific skills required.' };
    }

    const normalized = employeeSkills.map(s => s.toLowerCase().trim());
    const matched: string[] = [];
    const missing: string[] = [];

    for (const req of requiredSkills) {
      const reqLower = req.toLowerCase().trim();
      const found = normalized.some(s => s === reqLower);
      (found ? matched : missing).push(req);
    }

    const score = Math.round((matched.length / requiredSkills.length) * 100);

    let explanation = `${matched.length}/${requiredSkills.length} required skills.`;
    if (matched.length > 0) explanation += ` Has: ${matched.join(', ')}.`;
    if (missing.length > 0) explanation += ` Missing: ${missing.join(', ')}.`;

    return { score, explanation, matched, missing };
  }

  private calcAvailability(emp: ScoringEmployeeData): CriterionScore {
    if (!emp.hasWorkloadData) {
      return { score: 50, explanation: 'Insufficient data — no time entries recorded this month.' };
    }

    const { loadPct, norm, totalLogged, ptoHours } = emp.employedTime;
    const isPartTime = emp.workFormat === 'PART_TIME';

    const rawAvailability = Math.max(0, 100 - loadPct);
    const freeHours = Math.max(0, norm - totalLogged - ptoHours);

    let score: number;
    if (isPartTime) {
      score = Math.round(Math.min(100, (freeHours / FULL_TIME_NORM) * 100));
    } else {
      score = Math.round(rawAvailability);
    }

    score = Math.max(0, Math.min(100, score));

    const formatLabel = isPartTime ? 'Part-time' : 'Full-time';
    const explanation =
      `${rawAvailability}% capacity available (${Math.round(freeHours)}h free). ` +
      `${formatLabel}, norm: ${norm}h.` +
      (ptoHours > 0 ? ` PTO: ${ptoHours}h reduces effective availability.` : '');

    return { score, explanation };
  }

  private calcDomainExperience(emp: ScoringEmployeeData, domain: string | null): CriterionScore {
    if (!domain) {
      return { score: 0, explanation: 'No specific domain required.' };
    }

    const domainLower = domain.toLowerCase();

    const activeInDomain = emp.activeProjects.filter(p => p.domain?.toLowerCase() === domainLower);
    const pastInDomain = (emp.pastProjects ?? []).filter(
      p => p.domain?.toLowerCase() === domainLower
    );

    const total = activeInDomain.length + pastInDomain.length;

    const score = total === 0 ? 0 : total === 1 ? 40 : total === 2 ? 70 : 100;

    const names = [...activeInDomain.map(p => p.name), ...pastInDomain.map(p => p.name)];

    const explanation =
      total === 0
        ? `No experience in ${domain} domain.`
        : `Worked on ${total} ${domain} project(s): ${names.join(', ')}.`;

    return { score, explanation };
  }

  private calcRiskLevel(emp: ScoringEmployeeData): CriterionScore {
    if (!emp.hasWorkloadData) {
      return { score: 50, explanation: 'Insufficient data — no time entries recorded this month.' };
    }

    const { loadPct, overtimeHours, ptoHours, untrackedPct } = emp.employedTime;
    const isPartTime = emp.workFormat === 'PART_TIME';

    let score = 100;
    const risks: string[] = [];

    if (loadPct > 100) {
      score -= 40;
      risks.push(`Overloaded: ${loadPct}%`);
    } else if (loadPct >= 90) {
      score -= 20;
      risks.push(`Near capacity: ${loadPct}%`);
    }

    if (overtimeHours > 0) {
      score -= Math.min(25, Math.round(overtimeHours * 1.5));
      risks.push(`${overtimeHours}h overtime`);
    }

    if (ptoHours > 0) {
      score -= Math.min(15, Math.round(ptoHours / 2));
      risks.push(`${ptoHours}h PTO this month`);
    }

    if (untrackedPct >= 10) {
      score -= Math.min(10, Math.round(untrackedPct / 5));
      risks.push(`${untrackedPct}% untracked time`);
    }

    if (isPartTime) {
      score -= 5;
      risks.push('Part-time (limited hours)');
    }

    score = Math.max(0, Math.min(100, score));

    const label = score >= 80 ? 'Low risk' : score >= 50 ? 'Medium risk' : 'High risk';

    const explanation =
      risks.length === 0
        ? 'Low risk — no concerning factors.'
        : `${label}. Factors: ${risks.join('; ')}.`;

    return { score, explanation };
  }
}
