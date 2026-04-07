import type { AiEmployeeData } from '../components/EmployeeAiCard';

export function parseEmployees(content: string): {
  text: string;
  employees: AiEmployeeData[];
  isJsonStreaming: boolean;
} {
  const completedRegex =
    /```\s*(?:json\s*:\s*employees|json:employees|employees)\s*\n?([\s\S]*?)```/;
  const completedMatch = content.match(completedRegex);

  if (completedMatch) {
    let employees: AiEmployeeData[] = [];

    try {
      const parsed = JSON.parse(completedMatch[1]);
      if (Array.isArray(parsed)) {
        employees = parsed.map(normalizeEmployee).filter(Boolean) as AiEmployeeData[];
      }
    } catch {
      return { text: content, employees: [], isJsonStreaming: false };
    }

    const text = content
      .replace(completedRegex, '\n[EMPLOYEE_CARDS]\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return { text, employees, isJsonStreaming: false };
  }

  const streamingRegex = /```\s*(?:json\s*:\s*employees|json:employees|employees)\s*\n?[\s\S]*$/;
  const streamingMatch = content.match(streamingRegex);

  if (streamingMatch) {
    const text = content
      .replace(streamingRegex, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return { text, employees: [], isJsonStreaming: true };
  }

  return { text: content, employees: [], isJsonStreaming: false };
}

function normalizeEmployee(raw: Record<string, unknown>): AiEmployeeData | null {
  if (!raw?.name || typeof raw.name !== 'string') return null;

  return {
    name: raw.name,
    position: asString(raw.position),
    format: formatWorkType(asString(raw.format ?? raw.workFormat)),
    skills: asString(raw.skills ?? raw.skillsLabel),
    loadPct: asNumber(raw.loadPct),
    totalLogged: asNumber(raw.totalLogged),
    norm: asNumber(raw.norm),
    billablePct: asNumber(raw.billablePct),
    nonBillablePct: asNumber(raw.nonBillablePct),
    untrackedPct: asNumber(raw.untrackedPct),
    ptoHours: asNumber(raw.ptoHours),
    overtimeHours: asNumber(raw.overtimeHours),
    projects: asString(raw.projects),
    status: parseStatus(raw.status),
  };
}

function asString(val: unknown): string | undefined {
  if (typeof val === 'string' && val.length > 0) return val;
  return undefined;
}

function asNumber(val: unknown): number | undefined {
  if (typeof val === 'number' && !isNaN(val)) return val;
  if (typeof val === 'string') {
    const n = Number(val);
    if (!isNaN(n)) return n;
  }
  return undefined;
}

function parseStatus(val: unknown): AiEmployeeData['status'] | undefined {
  if (typeof val !== 'string') return undefined;
  const s = val.toLowerCase().replace(/[\s_-]/g, '');
  if (s === 'available') return 'available';
  if (s === 'nearcapacity') return 'near-capacity';
  if (s === 'busy') return 'busy';
  if (s === 'overloaded') return 'overloaded';
  return undefined;
}

function formatWorkType(raw?: string): string | undefined {
  if (!raw) return undefined;
  const lower = raw.toLowerCase().replace(/[-_]/g, '');
  if (lower === 'fulltime') return 'Full-time';
  if (lower === 'parttime') return 'Part-time';
  return raw;
}
