import { Trophy, AlertTriangle, ShieldCheck, Shield, ShieldAlert, Briefcase } from 'lucide-react';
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

function loadColor(loadPct: number): string {
  if (loadPct > 100) return 'text-red-600';
  if (loadPct >= 90) return 'text-amber-600';
  return 'text-muted-foreground';
}

function riskBadge(score: number) {
  if (score >= 80)
    return {
      label: 'Low risk',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: <ShieldCheck className="size-3" />,
    };
  if (score >= 50)
    return {
      label: 'Medium risk',
      cls: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: <Shield className="size-3" />,
    };
  return {
    label: 'High risk',
    cls: 'bg-red-50 text-red-700 border-red-200',
    icon: <ShieldAlert className="size-3" />,
  };
}

function medalEmoji(pos: number): string {
  if (pos === 1) return '🥇';
  if (pos === 2) return '🥈';
  if (pos === 3) return '🥉';
  return `#${pos}`;
}

function fmtPosition(p: string | null): string {
  if (!p) return '';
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
  return map[p] || p;
}

function fmtWork(wf: string): string {
  return wf === 'PART_TIME' ? 'Part-time' : 'Full-time';
}

function CriterionRow({ label, criterion }: { label: string; criterion: CriterionScore }) {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="space-y-1 cursor-default">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="text-muted-foreground">{label}</span>
              <span className={`font-medium ${scoreColor(criterion.score)}`}>
                {criterion.score}%
              </span>
            </div>
            <Progress
              value={criterion.score}
              className={`h-1.5 sm:h-2 ${progressColor(criterion.score)}`}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs text-xs">
          {criterion.explanation}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function SkillChips({
  skills,
  matched,
  missing,
}: {
  skills?: string[];
  matched?: string[];
  missing?: string[];
}) {
  if (!skills?.length && !missing?.length) return null;

  const matchedSet = new Set((matched ?? []).map(s => s.toLowerCase()));

  return (
    <div className="flex flex-wrap gap-1">
      {(skills ?? []).map(skill => {
        const isMatched = matchedSet.has(skill.toLowerCase());
        return (
          <span
            key={skill}
            className={`px-1.5 py-0.5 rounded text-[10px] sm:text-xs border ${
              isMatched
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-gray-50 text-gray-600 border-gray-200'
            }`}
          >
            {skill}
          </span>
        );
      })}
      {(missing ?? [])
        .filter(s => !(skills ?? []).map(sk => sk.toLowerCase()).includes(s.toLowerCase()))
        .map(skill => (
          <span
            key={`missing-${skill}`}
            className="px-1.5 py-0.5 rounded text-[10px] sm:text-xs border border-dashed bg-red-50 text-red-500 border-red-200"
          >
            {skill} ✗
          </span>
        ))}
    </div>
  );
}

function CandidateCard({ candidate, position }: { candidate: CandidateScoring; position: number }) {
  const risk = riskBadge(candidate.criteria.riskLevel.score);
  const posLabel = fmtPosition(candidate.position);
  const wfLabel = fmtWork(candidate.workFormat);
  const loadPct = candidate.loadPct;

  return (
    <Card className="border border-border shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-3 sm:p-4 space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="text-lg sm:text-xl flex-shrink-0">{medalEmoji(position)}</span>
            <div className="min-w-0">
              <h3 className="font-semibold text-xs sm:text-sm truncate">{candidate.name}</h3>
              <p className="text-[10px] sm:text-xs text-muted-foreground">
                {[posLabel, wfLabel].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
          <div className="flex-shrink-0 text-right">
            <span className={`text-xl sm:text-2xl font-bold ${scoreColor(candidate.totalScore)}`}>
              {candidate.totalScore}
            </span>
            <span className="text-xs sm:text-sm text-muted-foreground">/100</span>
          </div>
        </div>

        {loadPct !== undefined && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">Load:</span>
            <div className="flex-1 max-w-[120px]">
              <Progress
                value={Math.min(loadPct, 100)}
                className={`h-1.5 ${loadPct > 100 ? '[&>div]:bg-red-500' : loadPct >= 90 ? '[&>div]:bg-amber-500' : '[&>div]:bg-brand'}`}
              />
            </div>
            <span className={`font-medium ${loadColor(loadPct)}`}>
              {loadPct}%{loadPct > 100 && ' 🔥'}
            </span>
          </div>
        )}

        <div className="space-y-2">
          <CriterionRow label="Skills Match" criterion={candidate.criteria.skillsMatch} />
          <CriterionRow label="Availability" criterion={candidate.criteria.availability} />
          <CriterionRow label="Domain Experience" criterion={candidate.criteria.domainExperience} />
        </div>

        <SkillChips
          skills={candidate.skills}
          matched={candidate.matchedSkills}
          missing={candidate.missingSkills}
        />

        {candidate.activeProjects && candidate.activeProjects.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 text-[10px] sm:text-xs text-muted-foreground">
            <Briefcase className="size-3 flex-shrink-0" />
            {candidate.activeProjects.slice(0, 3).map((p, i) => (
              <span key={p.name}>
                {p.name}
                {p.domain && ` (${p.domain})`}
                {i < Math.min(candidate.activeProjects!.length, 3) - 1 && ','}
              </span>
            ))}
            {candidate.activeProjects.length > 3 && (
              <span>+{candidate.activeProjects.length - 3} more</span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium border cursor-default ${risk.cls}`}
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
          <span className="text-[10px] sm:text-xs text-muted-foreground">
            Risk: {candidate.criteria.riskLevel.score}/100
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function WeightsSummary({ result }: { result: ScoringResult }) {
  const w = result.weightsUsed;
  const weights = [
    { label: 'Skills', value: w.skillsMatch },
    { label: 'Availability', value: w.availability },
    { label: 'Domain', value: w.domainExperience },
    { label: 'Risk', value: w.riskLevel },
  ].filter(item => item.value > 0);

  return (
    <p className="text-[10px] sm:text-xs text-muted-foreground">
      Weights: {weights.map(item => `${item.label} ${Math.round(item.value * 100)}%`).join(' · ')}
    </p>
  );
}

interface ScoringCardsProps {
  scoring: ScoringResult;
}

export const ScoringCards: React.FC<ScoringCardsProps> = ({ scoring }) => {
  if (scoring.candidates.length === 0) {
    return (
      <Card className="border border-border">
        <CardContent className="p-4 sm:p-6 text-center text-sm text-muted-foreground">
          <AlertTriangle className="size-8 mx-auto mb-2 text-amber-500" />
          <p>{scoring.noCandidatesMessage || 'No candidates found for this query.'}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3 my-2">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Trophy className="size-4 text-brand" />
          <span className="text-xs sm:text-sm font-medium">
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
        <div className="flex items-start gap-2 p-2 sm:p-3 rounded-lg bg-amber-50 border border-amber-200 text-[10px] sm:text-xs text-amber-800">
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
