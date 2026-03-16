import { useEffect, useMemo, useRef } from 'react';
import { useForm, useFieldArray, useWatch, type Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { startOfWeek, endOfWeek, eachDayOfInterval, addWeeks, format, isSameDay } from 'date-fns';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { timeframeApi } from '../api/timeframe.api';
import type { TimeframeEntry } from '../types/timeframe.types';

const dayRowSchema = z
  .object({
    hours: z.string(),
    description: z.string(),
  })
  .superRefine((row, ctx) => {
    const val = parseFloat(row.hours);
    const hoursEntered = row.hours !== '' && !isNaN(val);
    const hasDescription = row.description.trim() !== '';

    if (!hoursEntered && !hasDescription) return;

    if (row.hours !== '' && row.hours !== '0' && row.hours !== '0.0') {
      if (isNaN(val) || val < 0 || val > 24) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['hours'],
          message: 'Enter a valid number of hours (0.0–24.0)',
        });
      }
    }

    if (!hoursEntered && hasDescription) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['hours'],
        message: 'Enter hours for this day',
      });
    }

    if (hoursEntered && !hasDescription) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['description'],
        message: 'Add a comment for days with logged hours',
      });
    }
  });

const weekFormSchema = z.object({
  days: z.array(dayRowSchema).length(7),
});

export type WeekFormValues = z.infer<typeof weekFormSchema>;
export type SaveResult = 'success' | 'validation-error' | 'no-data' | 'api-error';

const EMPTY_ROW = { hours: '', description: '' };
const makeEmptyDays = () => ({ days: Array.from({ length: 7 }, () => ({ ...EMPTY_ROW })) });

export function useProjectWeeklyTracking(
  projectId: string,
  weekOffset: number,
  open: boolean,
  initialValues?: WeekFormValues['days'],
  onInvalidWeek?: (weekStart: string) => void
) {
  const queryClient = useQueryClient();

  const { weekStart, weekEnd, weekStartStr, weekEndStr } = useMemo(() => {
    const base = addWeeks(new Date(), weekOffset);
    const weekStart = startOfWeek(base, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(base, { weekStartsOn: 1 });
    return {
      weekStart,
      weekEnd,
      weekStartStr: format(weekStart, 'yyyy-MM-dd'),
      weekEndStr: format(weekEnd, 'yyyy-MM-dd'),
    };
  }, [weekOffset]);

  const weekDays = useMemo(
    () => eachDayOfInterval({ start: weekStart, end: weekEnd }),
    [weekStart, weekEnd]
  );

  const form = useForm<WeekFormValues>({
    resolver: zodResolver(weekFormSchema),
    defaultValues: makeEmptyDays(),
    mode: 'onChange',
  });

  const { fields } = useFieldArray({ control: form.control, name: 'days' });

  const watchedDays = useWatch({ control: form.control, name: 'days' });
  const totalHours = useMemo(
    () => watchedDays.reduce((sum, row) => sum + (parseFloat(row.hours) || 0), 0),
    [watchedDays]
  );

  const { data: projectEntries = [], isLoading } = useQuery({
    queryKey: ['timeframes', 'week', weekStartStr, weekEndStr, projectId],
    queryFn: () => timeframeApi.getWeekEntries(weekStartStr, weekEndStr, projectId),
  });

  const entriesCacheRef = useRef<Record<string, TimeframeEntry[]>>({});

  useEffect(() => {
    entriesCacheRef.current[weekStartStr] = projectEntries;
  }, [projectEntries, weekStartStr]);

  const resetKeyRef = useRef('');

  useEffect(() => {
    const key = `${weekStartStr}|${projectEntries
      .map(e => `${e.id}:${e.hours}:${e.description}`)
      .join(',')}`;

    if (resetKeyRef.current === key) return;
    resetKeyRef.current = key;

    form.reset({
      days:
        initialValues ??
        weekDays.map(day => {
          const entry = projectEntries.find(e => isSameDay(new Date(e.date), day));
          return entry
            ? { hours: String(Number(entry.hours)), description: entry.description }
            : { ...EMPTY_ROW };
        }),
    });
  }, [projectEntries, weekDays, weekStartStr, form, initialValues]);

  useEffect(() => {
    if (!open) {
      resetKeyRef.current = '';
      entriesCacheRef.current = {};
    }
  }, [open]);

  const { mutateAsync: upsertEntry, isPending: isSavingEntry } = useMutation({
    mutationFn: timeframeApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['timeframes'] }),
  });

  const { mutateAsync: deleteEntry, isPending: isDeleting } = useMutation({
    mutationFn: (id: string) => timeframeApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['timeframes'] }),
  });

  const isSaving = isSavingEntry || isDeleting;

  const save = (allDrafts: Record<string, WeekFormValues['days']>): Promise<SaveResult> => {
    return form.trigger().then(isValid => {
      if (!isValid) return 'validation-error' as SaveResult;

      for (const [draftWeekStart, days] of Object.entries(allDrafts)) {
        if (draftWeekStart === weekStartStr) continue;
        const result = weekFormSchema.safeParse({ days });

        if (!result.success) {
          for (const issue of result.error.issues) {
            const path = issue.path.join('.') as Path<WeekFormValues>;
            form.setError(path, { type: 'manual', message: issue.message });
          }

          if (draftWeekStart !== weekStartStr) {
            onInvalidWeek?.(draftWeekStart);
          }

          return 'validation-error';
        }
      }

      const hasAnyData = Object.values(allDrafts).some(days =>
        days.some(row => row.hours !== '' || row.description.trim() !== '')
      );

      if (!hasAnyData) return 'no-data' as SaveResult;

      return Promise.all(
        Object.entries(allDrafts).flatMap(([draftWeekStart, days]) => {
          const weekEntries = entriesCacheRef.current[draftWeekStart] ?? [];
          return eachDayOfInterval({
            start: new Date(draftWeekStart),
            end: endOfWeek(new Date(draftWeekStart), { weekStartsOn: 1 }),
          }).map(async (day, i) => {
            const row = days[i];
            const hoursVal = parseFloat(row.hours);
            const isEmpty = (row.hours === '' || hoursVal === 0) && row.description.trim() === '';

            const existing = weekEntries.find(e => isSameDay(new Date(e.date), day));

            if (isEmpty) {
              if (existing) await deleteEntry(existing.id);
              return;
            }

            if (row.description.trim() !== '') {
              await upsertEntry({
                projectId,
                date: format(day, 'yyyy-MM-dd'),
                hours: hoursVal,
                description: row.description,
              });
            }
          });
        })
      )
        .then(() => 'success' as SaveResult)
        .catch(() => 'api-error' as SaveResult);
    });
  };

  return { form, fields, weekDays, weekStart, weekEnd, totalHours, isLoading, isSaving, save };
}
