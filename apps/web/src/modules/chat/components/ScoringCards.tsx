import { Trophy, AlertTriangle, Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Progress } from '@/shared/components/ui/progress';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/shared/components/ui/tooltip';
import type { ScoringResult, CandidateScoring, CriterionScore } from '../types/scoring';

function scoreColor(score: number): string {
  if (score >= 80) return 'text-brand';
  if (score >= 50) return 'text-amber-500';
  return 'text-red-500';
}

function progressColor(score: number): string {
  if (score >= 80) return '[&>div]:bg-brand';
  if (score >= 50) return '[&>div]:bg-amber-500';
  return '[&>div]:bg-red-500';
}

function riskBadge(score: number): { label: string; variant: string; icon: React.ReactNode } {
  if (score >= 80)
    return {
      label: 'Low risk',
      variant: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: <ShieldCheck className="size-3" />,
    };
  if (score >= 50)
    return {
      label: 'Medium risk',
      variant: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: <Shield className="size-3" />,
    };
  return {
    label: 'High risk',
    variant: 'bg-red-50 text-red-700 border-red-200',
    icon: <ShieldAlert className="size-3" />,
  };
}

function medalEmoji(position: number): string {
  if (position === 1) return '🥇';
  if (position === 2) return '🥈';
  if (position === 3) return '🥉';
  return `#${position}`;
}

function formatPosition(position: string | null): string {
  if (!position) return '';
  const map: Record<string, string> = {
    DEVELOPER: 'Developer',
    TECH_LEAD: 'Tech Lead',
    DESIGNER: 'Designer',
    PROJECT_MANAGER: 'Project Manager',
    QA: 'QA',
    TEAM_LEAD: 'Team Lead',
    HELPER: 'Helper',
    OTHER: 'Other',
  };
  return map[position] || position;
}

function formatWorkFormat(wf: string): string {
  return wf === 'PART_TIME' ? 'Part-time' : 'Full-time';
}

// ─── Criterion Row ───────────────────────────────────────────────────────────

function CriterionRow({ label, criterion }: { label: string; criterion: CriterionScore }) {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="space-y-1 cursor-default">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{label}</span>
              <span className={`font-medium ${scoreColor(criterion.score)}`}>
                {criterion.score}%
              </span>
            </div>
            <Progress value={criterion.score} className={`h-2 ${progressColor(criterion.score)}`} />
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs text-xs">
          {criterion.explanation}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// ─── Single Candidate Card ───────────────────────────────────────────────────

function CandidateCard({ candidate, position }: { candidate: CandidateScoring; position: number }) {
  const risk = riskBadge(candidate.criteria.riskLevel.score);
  const posLabel = formatPosition(candidate.position);
  const wfLabel = formatWorkFormat(candidate.workFormat);

  return (
    <Card className="border border-border shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xl flex-shrink-0">{medalEmoji(position)}</span>
            <div className="min-w-0">
              <h3 className="font-semibold text-sm truncate">{candidate.name}</h3>
              <p className="text-xs text-muted-foreground">
                {[posLabel, wfLabel].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
          <div className="flex-shrink-0 text-right">
            <span className={`text-2xl font-bold ${scoreColor(candidate.totalScore)}`}>
              {candidate.totalScore}
            </span>
            <span className="text-sm text-muted-foreground">/100</span>
          </div>
        </div>

        <div className="space-y-3">
          <CriterionRow label="Skills Match" criterion={candidate.criteria.skillsMatch} />
          <CriterionRow label="Availability" criterion={candidate.criteria.availability} />
          <CriterionRow label="Domain Experience" criterion={candidate.criteria.domainExperience} />
        </div>

        <div className="flex items-center justify-between pt-1">
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border cursor-default ${risk.variant}`}
                >
                  {risk.icon}
                  {risk.label}
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs text-xs">
                {candidate.criteria.riskLevel.explanation}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <span className="text-xs text-muted-foreground">
            Risk score: {candidate.criteria.riskLevel.score}/100
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Weights Summary ─────────────────────────────────────────────────────────

function WeightsSummary({ result }: { result: ScoringResult }) {
  const w = result.weightsUsed;
  const weights = [
    { label: 'Skills', value: w.skillsMatch },
    { label: 'Availability', value: w.availability },
    { label: 'Domain', value: w.domainExperience },
    { label: 'Risk', value: w.riskLevel },
  ].filter(item => item.value > 0);

  return (
    <p className="text-xs text-muted-foreground">
      Weights: {weights.map(item => `${item.label} ${Math.round(item.value * 100)}%`).join(' · ')}
    </p>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

interface ScoringCardsProps {
  scoring: ScoringResult;
}

export const ScoringCards: React.FC<ScoringCardsProps> = ({ scoring }) => {
  if (scoring.candidates.length === 0) {
    return (
      <Card className="border border-border">
        <CardContent className="p-6 text-center text-sm text-muted-foreground">
          <AlertTriangle className="size-8 mx-auto mb-2 text-amber-500" />
          <p>{scoring.noCandidatesMessage || 'No candidates found for this query.'}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3 my-2">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Trophy className="size-4 text-brand" />
          <span className="text-sm font-medium">
            {scoring.candidates.length} candidate{scoring.candidates.length > 1 ? 's' : ''} scored
            {scoring.totalEvaluated && scoring.totalEvaluated > scoring.candidates.length && (
              <span className="text-muted-foreground font-normal">
                {' '}
                (out of {scoring.totalEvaluated})
              </span>
            )}
          </span>
        </div>
        <WeightsSummary result={scoring} />
      </div>

      {scoring.noCandidatesMessage && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
          <AlertTriangle className="size-4 flex-shrink-0 mt-0.5" />
          <p>{scoring.noCandidatesMessage}</p>
        </div>
      )}

      <div className="grid gap-3">
        {scoring.candidates.map((candidate, i) => (
          <CandidateCard key={candidate.name} candidate={candidate} position={i + 1} />
        ))}
      </div>
    </div>
  );
};
