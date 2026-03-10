export interface TimeframeEntry {
  id: string;
  projectId: string;
  date: string;
  hours: number;
  description: string;
  project: { name: string; emoji: string | null };
}

export interface CreateTimeframeDto {
  projectId: string;
  date: string;
  hours: number;
  description: string;
}

export interface UpdateTimeframeDto {
  hours?: number;
  description?: string;
}
