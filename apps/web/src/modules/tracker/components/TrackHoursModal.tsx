import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { format } from 'date-fns';
import { BriefcaseBusiness } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/shared/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import { Textarea } from '@/shared/components/ui/textarea';
import { Input } from '@/shared/components/ui/input';
import { Button } from '@/shared/components/ui/button';
import { Label } from '@/shared/components/ui/label';
import type { Control, UseFormRegister, FieldError } from 'react-hook-form';
import type { TimeframeEntry } from '../types/timeframe.types';
import type { Project } from '@/modules/projects/types/projects.type';

interface TrackHoursModalProps {
  open: boolean;
  date: Date;
  projects: Project[];
  editingEntry?: TimeframeEntry | null;
  onClose: () => void;
  onSubmit: (data: FormValues) => void;
  isSubmitting: boolean;
}

export interface FormValues {
  projectId: string;
  hours: number;
  description: string;
}

interface ProjectFieldProps {
  control: Control<FormValues>;
  projects: Project[];
  error?: FieldError;
}

interface HoursFieldProps {
  register: UseFormRegister<FormValues>;
  error?: FieldError;
}

interface CommentFieldProps {
  register: UseFormRegister<FormValues>;
  error?: FieldError;
}

export default function TrackHoursModal({
  open,
  date,
  projects,
  editingEntry,
  onClose,
  onSubmit,
  isSubmitting,
}: TrackHoursModalProps) {
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>();

  useEffect(() => {
    if (!open) return;

    if (editingEntry) {
      reset({
        projectId: editingEntry.projectId,
        hours: Number(editingEntry.hours),
        description: editingEntry.description,
      });
    } else {
      reset({ projectId: '', hours: undefined, description: '' });
    }
  }, [open, editingEntry, reset]);

  return (
    <Dialog open={open} onOpenChange={isOpen => !isOpen && onClose()}>
      <DialogContent className="rounded-sm">
        <DialogHeader className="border-b border-gray-200 pb-4">
          <div className="flex flex-col justify-between">
            <DialogTitle className="text-lg font-bold text-gray-900">Track Hours</DialogTitle>
            <DialogDescription className="text-sm text-gray-500 mt-0.5">
              {format(date, 'EEEE')} | {format(date, 'd MMMM')}
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
          <ProjectField control={control} projects={projects} error={errors.projectId} />
          <HoursField register={register} error={errors.hours} />
          <CommentField register={register} error={errors.description} />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-brand hover:bg-brand-dark text-white"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ProjectField({ control, projects, error }: ProjectFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="flex items-center gap-0.5">
        Project<span className="text-brand">*</span>
      </Label>
      <Controller
        name="projectId"
        control={control}
        rules={{ required: 'Select a project' }}
        render={({ field }) => (
          <Select value={field.value} onValueChange={field.onChange}>
            <SelectTrigger className={error ? 'border-red-500' : ''}>
              <BriefcaseBusiness className="w-4 h-4 text-gray-400 shrink-0" />
              <SelectValue placeholder="Select a project" />
            </SelectTrigger>
            <SelectContent>
              {projects
                .filter(project => project.status === 'IN_PROGRESS')
                .map(project => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        )}
      />
      {error && <p className="text-xs text-red-500">{error.message}</p>}
    </div>
  );
}

function HoursField({ register, error }: HoursFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="flex items-center gap-0.5">
        Hours worked <span className="text-brand">*</span>
      </Label>
      <div className="flex items-center gap-3">
        <Input
          type="number"
          step="0.1"
          placeholder="0.0"
          inputMode="decimal"
          className={`w-24 ${error ? 'border-red-500' : ''}`}
          {...register('hours', {
            required: 'Enter number of hours',
            valueAsNumber: true,
            validate: value => {
              if (isNaN(value)) return 'Enter a valid number (0.1–24)';
              if (value <= 0) return 'Enter a valid number (0.1–24)';
              if (value > 24) return 'Enter a valid number (0.1–24)';
              return true;
            },
          })}
        />
        <span className="text-sm text-gray-400">hours</span>
      </div>
      {error && <p className="text-xs text-red-500">{error.message}</p>}
    </div>
  );
}

function CommentField({ register, error }: CommentFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="flex items-center gap-0.5">
        Comment <span className="text-brand">*</span>
      </Label>
      <Textarea
        placeholder="Describe the work done"
        rows={4}
        maxLength={300}
        className={`resize-none wrap-anywhere ${error ? 'border-red-500' : ''}`}
        {...register('description', {
          required: 'Add a comment',
          maxLength: { value: 300, message: 'Comment is too long (max 300 characters)' },
        })}
      />
      {error && <p className="text-xs text-red-500">{error.message}</p>}
    </div>
  );
}
