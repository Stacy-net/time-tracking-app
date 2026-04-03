export interface ScoringWeights {
  skillsMatch: number;
  availability: number;
  domainExperience: number;
  riskLevel: number;
}

export interface CriterionScore {
  score: number;
  explanation: string;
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
  weightsUsed?: ScoringWeights;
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
