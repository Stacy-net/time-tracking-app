import { TechnologyType } from '@time-tracking-app/database';

export const FULL_TIME_NORM = 160;

const CATEGORY_TO_TYPE: Record<string, TechnologyType> = {
  backend: 'BACKEND',
  frontend: 'FRONTEND',
  design: 'DESIGN',
  ai: 'AI',
};

export function parseTechnologyInput(raw?: string): {
  tech: string | undefined;
  techType: TechnologyType | undefined;
} {
  const cleaned = raw?.trim() || undefined;
  if (!cleaned) return { tech: undefined, techType: undefined };

  const mapped = CATEGORY_TO_TYPE[cleaned.toLowerCase()];
  return mapped ? { tech: undefined, techType: mapped } : { tech: cleaned, techType: undefined };
}

export const employeeBaseSelect = {
  id: true,
  realName: true,
  username: true,
  position: true,
  workFormat: true,
} as const;

export function employeeName(emp: { realName: string | null; username: string | null }): string {
  return emp.realName ?? emp.username ?? 'Unknown';
}
