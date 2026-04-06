import type { ScoringResult } from '../types/scoring';

const SCORING_REGEX = /<!-- SCORING_DATA:([\s\S]*?):END_SCORING_DATA -->/;

export function parseScoring(content: string): {
  text: string;
  scoring: ScoringResult | null;
} {
  const match = content.match(SCORING_REGEX);

  if (!match) {
    return { text: content, scoring: null };
  }

  const text = content.replace(SCORING_REGEX, '').trimEnd();

  try {
    const scoring = JSON.parse(match[1]) as ScoringResult;
    return { text, scoring };
  } catch {
    console.error('[parseScoring] Failed to parse scoring JSON');
    return { text, scoring: null };
  }
}
