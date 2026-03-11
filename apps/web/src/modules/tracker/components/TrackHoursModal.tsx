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
      <DialogContent showCloseButton={false} className="rounded-sm">
        <DialogHeader className="border-b border-gray-200 pb-4">
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-lg font-bold text-gray-900">Track Hours</DialogTitle>
              <DialogDescription className="text-sm text-gray-500 mt-0.5">
                {format(date, 'EEEE')} | {format(date, 'd MMMM')}
              </DialogDescription>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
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
                  <SelectTrigger className={errors.projectId ? 'border-red-500' : ''}>
                    <BriefcaseBusiness className="w-4 h-4 text-gray-400 shrink-0" />
                    <SelectValue placeholder="Select a project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map(project => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.projectId && <p className="text-xs text-red-500">{errors.projectId.message}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <Label className="flex items-center gap-0.5">
              Hours worked <span className="text-brand">*</span>
            </Label>
            <div className="flex items-center gap-3">
              <Input
                type="number"
                step="0.1"
                placeholder="0.0"
                className={`w-24 ${errors.hours ? 'border-red-500' : ''}`}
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
            {errors.hours && <p className="text-xs text-red-500">{errors.hours.message}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <Label className="flex items-center gap-0.5">
              Comment <span className="text-brand">*</span>
            </Label>
            <Textarea
              placeholder="Describe the work done"
              rows={4}
              maxLength={300}
              className={`resize-none break-all ${errors.description ? 'border-red-500' : ''}`}
              {...register('description', {
                required: 'Add a comment',
                maxLength: { value: 300, message: 'Comment is too long (max 300 characters)' },
              })}
            />
            {errors.description && (
              <p className="text-xs text-red-500">{errors.description.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-brand hover:brightness-90 text-white"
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
