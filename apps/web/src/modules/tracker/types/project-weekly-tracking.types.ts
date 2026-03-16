export interface DayFormRow {
  hours: string;
  description: string;
}

export interface ProjectTrackHoursModalProps {
  open: boolean;
  projectId: string;
  projectName: string;
  onClose: () => void;
  onSaveSuccess: () => void;
}
