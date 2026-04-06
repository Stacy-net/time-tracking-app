export interface ScoringWeights {
  skillsMatch: number;
  availability: number;
  domainExperience: number;
  riskLevel: number;
}

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  skillsMatch: 0.35,
  availability: 0.3,
  domainExperience: 0.2,
  riskLevel: 0.15,
};

export interface CriterionScore {
  score: number; // 0–100
  explanation: string;
  matched?: string[];
  missing?: string[];
}

export interface CandidateScoring {
  name: string;
  position: string | null;
  workFormat: string;
  totalScore: number;
  criteria: {
    skillsMatch: CriterionScore;
    availability: CriterionScore;
    domainExperience: CriterionScore;
    riskLevel: CriterionScore;
  };
  weightsUsed: ScoringWeights;
  skills?: string[];
  matchedSkills?: string[];
  missingSkills?: string[];
  loadPct?: number;
  activeProjects?: Array<{ name: string; domain?: string | null }>;
}

export interface ScoringResult {
  query: string;
  weightsUsed: ScoringWeights;
  weightsExplanation: string;
  candidates: CandidateScoring[];
  totalEvaluated?: number;
  noCandidatesMessage?: string;
  suggestions?: Array<{ name: string; skills: string[]; totalScore: number }>;
}

export interface ScoringEmployeeData {
  id: string;
  name: string;
  position: string | null;
  workFormat: string;
  skills: string[];
  hasWorkloadData: boolean;
  activeProjects: Array<{
    name: string;
    domain?: string | null;
    position?: string | null;
    pm?: string | null;
  }>;
  pastProjects?: Array<{
    name: string;
    domain: string | null;
  }>;
  employedTime: {
    loadPct: number;
    totalLogged: number;
    norm: number;
    overtimeHours: number;
    ptoHours: number;
    untrackedHours: number;
    billableHours: number;
    nonBillableHours: number;
    untrackedPct: number;
  };
  perProject?: Array<{
    projectName: string;
    projectDomain?: string | null;
    hours: number;
  }>;
}

export interface ScoringRequirements {
  requiredSkills: string[];
  domain: string | null;
  projectName: string | null;
}

export interface WeightOptions {
  hasProject: boolean;
  hasDomain: boolean;
  prioritizeAvailability: boolean;
}
