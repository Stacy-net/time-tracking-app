import { useEffect, useMemo, useRef } from 'react';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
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
    // const hasHours = row.hours !== '' && !isNaN(val) && val > 0;
    const hoursEntered = row.hours !== '' && !isNaN(val);

    if (row.hours !== '' && row.hours !== '0' && row.hours !== '0.0') {
      if (isNaN(val) || val < 0 || val > 24) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['hours'],
          message: 'Enter a valid number of hours (0.0–24.0)',
        });
      }
    }

    if (hoursEntered && row.description.trim() === '') {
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
export type SaveResult = 'success' | 'validation-error' | 'no-data';

const EMPTY_ROW = { hours: '', description: '' };
const makeEmptyDays = () => ({ days: Array.from({ length: 7 }, () => ({ ...EMPTY_ROW })) });

export function useProjectWeeklyTracking(projectId: string, weekOffset: number) {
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

  const { data: savedEntries = [], isLoading } = useQuery({
    queryKey: ['timeframes', 'week', weekStartStr, weekEndStr],
    queryFn: () => timeframeApi.getWeekEntries(weekStartStr, weekEndStr),
  });

  const projectEntries = useMemo(
    () => savedEntries.filter((e: TimeframeEntry) => e.projectId === projectId),
    [savedEntries, projectId]
  );

  const resetKeyRef = useRef('');

  useEffect(() => {
    const key = `${weekStartStr}|${projectEntries
      .map(e => `${e.id}:${e.hours}:${e.description}`)
      .join(',')}`;

    if (resetKeyRef.current === key) return;
    resetKeyRef.current = key;

    form.reset({
      days: weekDays.map(day => {
        const entry = projectEntries.find(e => isSameDay(new Date(e.date), day));
        return entry
          ? { hours: String(Number(entry.hours)), description: entry.description }
          : { ...EMPTY_ROW };
      }),
    });
  }, [projectEntries, weekDays, weekStartStr, form]);

  const { mutateAsync: upsertEntry, isPending: isSaving } = useMutation({
    mutationFn: timeframeApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['timeframes'] }),
  });

  const save = (): Promise<SaveResult> =>
    new Promise(resolve => {
      form.handleSubmit(
        async ({ days }) => {
          const hasAnyData = days.some(row => {
            const val = parseFloat(row.hours);
            return !isNaN(val) && val > 0;
          });

          if (!hasAnyData) {
            resolve('no-data');
            return;
          }

          await Promise.all(
            weekDays.map(async (day, i) => {
              const row = days[i];
              const hoursVal = parseFloat(row.hours);
              // if (isNaN(hoursVal) || hoursVal <= 0) return;
              if (row.hours === '' || isNaN(hoursVal) || row.description.trim() === '') return;

              await upsertEntry({
                projectId,
                date: format(day, 'yyyy-MM-dd'),
                hours: hoursVal,
                description: row.description,
              });
            })
          );

          resolve('success');
        },
        () => resolve('validation-error')
      )();
    });

  return { form, fields, weekDays, weekStart, weekEnd, totalHours, isLoading, isSaving, save };
}
