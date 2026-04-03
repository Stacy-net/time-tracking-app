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

export function parseTechnologies(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[,;&]+/)
    .map(s => s.trim())
    .filter(Boolean);
}

export function resolvePeriod(year?: number, month?: number) {
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  const resolvedMonth = month ?? currentMonth;

  let resolvedYear: number;
  if (year != null && year >= currentYear - 1 && year <= currentYear + 1) {
    resolvedYear = year;
  } else {
    resolvedYear = currentYear;
    if (year != null && year !== currentYear) {
      console.warn(`[resolvePeriod] Ignored suspicious year=${year}, defaulting to ${currentYear}`);
    }
  }

  const monthStart = new Date(Date.UTC(resolvedYear, resolvedMonth - 1, 1));
  const nextMonthStart = new Date(Date.UTC(resolvedYear, resolvedMonth, 1));
  return { resolvedYear, resolvedMonth, monthStart, nextMonthStart };
}

export function sanitizeToolInput(params: {
  year?: number;
  month?: number;
  technology?: string;
  projectDomain?: string;
  workFormat?: string;
  availableOnly?: boolean;
  overloadedOnly?: boolean;
}) {
  return {
    year: params.year && params.year > 0 ? params.year : undefined,
    month: params.month && params.month > 0 ? params.month : undefined,
    technology: params.technology?.trim() || undefined,
    projectDomain: params.projectDomain?.trim() || undefined,
    workFormat: params.workFormat?.trim() || undefined,
    availableOnly: params.availableOnly === true ? true : undefined,
    overloadedOnly: params.overloadedOnly === true ? true : undefined,
  };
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
