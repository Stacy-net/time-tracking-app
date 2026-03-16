import { useState, useMemo, useEffect } from 'react';
import {
  format,
  isWeekend,
  isAfter,
  isToday,
  startOfDay,
  addWeeks,
  startOfWeek,
  endOfWeek,
  differenceInCalendarWeeks,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Controller, useWatch } from 'react-hook-form';
import { useToast } from '@/shared/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { TOAST_MESSAGES } from '@/shared/config/toast-messages';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/shared/components/ui/dialog';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { useProjectWeeklyTracking, type WeekFormValues } from '../hooks/useProjectWeeklyTracking';
import { timeframeApi } from '../api/timeframe.api';
import type { ProjectTrackHoursModalProps } from '../types/project-weekly-tracking.types';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function getDotColor(hours: number, isWeekendDay: boolean, isFuture: boolean, day: Date): string {
  if (isFuture || isWeekendDay) return 'bg-gray-200';
  if (hours === 0) return isToday(day) ? 'border-2 border-brand bg-white' : 'bg-gray-200';
  if (hours < 8) return 'bg-yellow-400';
  if (hours <= 9) return 'bg-brand';
  return 'bg-red-500';
}

export default function ProjectTrackHoursModal({
  open,
  projectId,
  projectName,
  onClose,
  onSaveSuccess,
}: ProjectTrackHoursModalProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const weekStartStr = useMemo(() => {
    const base = addWeeks(new Date(), weekOffset);
    return format(startOfWeek(base, { weekStartsOn: 1 }), 'yyyy-MM-dd');
  }, [weekOffset]);

  const [drafts, setDrafts] = useState<Record<string, WeekFormValues['days']>>({});

  const { form, fields, weekDays, weekStart, weekEnd, totalHours, isLoading, isSaving, save } =
    useProjectWeeklyTracking(
      projectId,
      weekOffset,
      open,
      drafts[weekStartStr],
      invalidWeekStart => {
        const baseWeekStart = startOfWeek(new Date(), { weekStartsOn: 1 });

        const newOffset = differenceInCalendarWeeks(new Date(invalidWeekStart), baseWeekStart, {
          weekStartsOn: 1,
        });

        setWeekOffset(newOffset);
      }
    );

  useEffect(() => {
    form.trigger();
  }, [weekOffset, form]);

  const [noDataError, setNoDataError] = useState(false);

  const watchedDays = useWatch({ control: form.control, name: 'days' });

  const prefetchWeek = (offset: number) => {
    const base = addWeeks(new Date(), offset);
    const from = format(startOfWeek(base, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const to = format(endOfWeek(base, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    queryClient.prefetchQuery({
      queryKey: ['timeframes', 'week', from, to, projectId],
      queryFn: () => timeframeApi.getWeekEntries(from, to, projectId),
    });
  };

  const handleSave = async () => {
    setNoDataError(false);
    const currentDays = form.getValues('days');
    currentDays.forEach((row, i) => {
      if (row.hours === '0' && row.description.trim() === '') {
        form.setValue(`days.${i}.hours`, '', { shouldValidate: false });
      }
    });
    const allDrafts = { ...drafts, [weekStartStr]: form.getValues('days') };
    const result = await save(allDrafts);

    if (result === 'success') {
      setDrafts({});
      setWeekOffset(0);
      toast(TOAST_MESSAGES.TRACKER.ENTRY_CREATED);
      onSaveSuccess();
    } else if (result === 'no-data') {
      setNoDataError(true);
    } else if (result === 'api-error') {
      toast({ variant: 'destructive', ...TOAST_MESSAGES.TRACKER.SAVE_FAILED });
    } else if (result === 'validation-error') {
      toast({ variant: 'destructive', ...TOAST_MESSAGES.TRACKER.VALIDATION_ERROR });
    }
  };

  const handleClose = () => {
    setNoDataError(false);
    setWeekOffset(0);
    setDrafts({});
    form.reset();
    onClose();
  };

  const handleWeekChange = (direction: 'prev' | 'next') => {
    setNoDataError(false);
    const currentValues = form.getValues('days');
    setDrafts(prev => ({ ...prev, [weekStartStr]: currentValues }));
    form.reset();
    setWeekOffset(w => (direction === 'prev' ? w - 1 : w + 1));
  };

  const weekRangeLabel = `${format(weekStart, 'd MMM')} – ${format(weekEnd, 'd MMM yyyy')}`;

  return (
    <Dialog open={open} onOpenChange={isOpen => !isOpen && handleClose()}>
      <DialogContent className="!max-w-[700px] w-[calc(100vw-2rem)] rounded-sm max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b border-gray-200 pb-4">
          <DialogTitle className="text-lg font-bold text-gray-900">Track Hours</DialogTitle>
          <DialogDescription className="text-sm text-gray-500 mt-0.5">
            {projectName}
          </DialogDescription>

          <div className="flex items-center justify-center gap-2 mt-3">
            <button
              onClick={() => handleWeekChange('prev')}
              onMouseEnter={() => prefetchWeek(weekOffset - 1)}
              className="p-2 rounded-md border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600" />
            </button>
            <span className="text-sm font-medium text-gray-800 min-w-[180px] text-center border border-gray-200 rounded-md px-4 py-2">
              {weekRangeLabel}
            </span>
            <button
              onClick={() => handleWeekChange('next')}
              onMouseEnter={() => weekOffset < 0 && prefetchWeek(weekOffset + 1)}
              disabled={weekOffset >= 0}
              className="p-2 rounded-md border border-gray-200 hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 text-gray-600" />
            </button>
          </div>
        </DialogHeader>

        <div className="flex flex-col divide-y divide-gray-100 py-1 min-h-[420px]">
          {isLoading
            ? Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 py-4">
                  <div className="flex items-center gap-2 w-40 shrink-0">
                    <div className="w-2.5 h-2.5 rounded-full bg-gray-200 shrink-0" />
                    <div className="flex flex-col gap-1">
                      <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                      <div className="h-3 w-14 bg-gray-100 rounded animate-pulse" />
                    </div>
                  </div>
                  <div className="flex flex-1 gap-2">
                    <div className="h-9 w-[72px] bg-gray-100 rounded animate-pulse" />
                    <div className="h-9 flex-1 bg-gray-100 rounded animate-pulse" />
                  </div>
                </div>
              ))
            : fields.map((field, i) => {
                const day = weekDays[i];
                const isWeekendDay = isWeekend(day);
                const isFuture = isAfter(startOfDay(day), startOfDay(new Date()));
                const hoursError = form.formState.errors.days?.[i]?.hours;
                const descError = form.formState.errors.days?.[i]?.description;
                const hoursValue = parseFloat(watchedDays?.[i]?.hours) || 0;

                return (
                  <div key={field.id} className="flex items-center gap-4 py-4">
                    <div className="flex items-center gap-2 w-40 shrink-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${getDotColor(hoursValue, isWeekendDay, isFuture, day)}`}
                      />
                      <div className="flex flex-col">
                        <span
                          className={`text-sm font-semibold leading-tight ${isWeekendDay ? 'text-gray-400' : 'text-gray-800'}`}
                        >
                          {DAY_NAMES[i]}
                        </span>
                        <span className="text-xs text-gray-400">{format(day, 'd MMMM')}</span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col gap-1">
                      <div className="flex gap-2">
                        <Controller
                          control={form.control}
                          name={`days.${i}.hours`}
                          render={({ field: f }) => (
                            <Input
                              {...f}
                              type="number"
                              step="0.1"
                              min="0"
                              max="24"
                              placeholder="0.0"
                              disabled={isFuture}
                              className={`w-[72px] text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${hoursError ? 'border-red-500' : ''} ${isFuture ? 'bg-gray-50 text-gray-400' : ''}`}
                            />
                          )}
                        />
                        <Controller
                          control={form.control}
                          name={`days.${i}.description`}
                          render={({ field: f }) => (
                            <Input
                              {...f}
                              type="text"
                              placeholder={
                                isWeekendDay
                                  ? 'If needed, add a comment...'
                                  : 'Add a comment (describe the work done)'
                              }
                              disabled={isFuture}
                              className={`flex-1 ${descError ? 'border-red-500' : ''} ${isFuture ? 'bg-gray-50 text-gray-400' : ''}`}
                            />
                          )}
                        />
                      </div>
                      {hoursError && <p className="text-xs text-red-500">{hoursError.message}</p>}
                      {descError && <p className="text-xs text-red-500">{descError.message}</p>}
                    </div>
                  </div>
                );
              })}
        </div>

        <DialogFooter className="flex items-center justify-end border-t border-gray-200 pt-4 gap-3">
          {noDataError && (
            <p className="text-xs text-red-500 mr-auto">Please fill in at least one day</p>
          )}
          <span className="text-sm text-gray-600 font-medium whitespace-nowrap">
            Total for the week:{' '}
            <span className="text-gray-900 font-bold">{totalHours.toFixed(1)}h</span>
          </span>
          <Button variant="outline" onClick={handleClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            className="bg-brand hover:bg-brand-dark text-white"
            onClick={handleSave}
            disabled={isSaving || isLoading}
          >
            {isSaving ? 'Saving...' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
