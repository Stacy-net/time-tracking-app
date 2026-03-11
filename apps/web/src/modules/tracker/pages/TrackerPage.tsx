import { useState } from 'react';
import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addWeeks,
  format,
  isSameDay,
  startOfMonth,
  endOfMonth,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, X } from 'lucide-react';
import { useTimeframeEntries } from '../hooks/useTimeframeEntries';
import { useCreateTimeframe } from '../hooks/useCreateTimeframe';
import { useUpdateTimeframe } from '../hooks/useUpdateTimeframe';
import { useDeleteTimeframe } from '../hooks/useDeleteTimeframe';
import { useToast } from '@hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import { projectsApi } from '@/shared/api/projects';
import { TOAST_MESSAGES } from '@/shared/config/toast-messages';
import DayBlock from '../components/DayBlock';
import Calendar from '../components/Calendar';
import TrackHoursModal from '../components/TrackHoursModal';
import DeleteConfirmDialog from '../components/DeleteConfirmDialog';
import type { TimeframeEntry } from '../types/timeframe.types';
import type { FormValues } from '../components/TrackHoursModal';

export default function WeeklyTrackerPage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const baseDate = addWeeks(new Date(), weekOffset);
  const weekStart = startOfWeek(baseDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(baseDate, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const monthStart = format(startOfMonth(baseDate), 'yyyy-MM-dd');
  const monthEnd = format(endOfMonth(baseDate), 'yyyy-MM-dd');
  const { toast } = useToast();

  const { data: monthEntries = [] } = useTimeframeEntries(new Date(monthStart), new Date(monthEnd));

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [editingEntry, setEditingEntry] = useState<TimeframeEntry | null>(null);
  const [deletingEntry, setDeletingEntry] = useState<TimeframeEntry | null>(null);
  const [calendarSelectedDate, setCalendarSelectedDate] = useState<Date>(new Date());
  const [calendarOpen, setCalendarOpen] = useState(false);

  const { data: entries = [] } = useTimeframeEntries(weekStart, weekEnd);
  const { data: projects = [] } = useQuery({
    queryKey: ['my-projects'],
    queryFn: projectsApi.getMyProjects,
  });

  const { mutate: createEntry, isPending: isCreating } = useCreateTimeframe();
  const { mutate: updateEntry, isPending: isUpdating } = useUpdateTimeframe();
  const { mutate: deleteEntry } = useDeleteTimeframe();

  const totalWeekHours = entries.reduce((sum, e) => sum + Number(e.hours), 0);

  const getEntriesForDay = (date: Date): TimeframeEntry[] =>
    entries.filter(e => isSameDay(new Date(e.date), date));

  const handleTrack = (date: Date) => {
    setSelectedDate(date);
    setEditingEntry(null);
    setModalOpen(true);
  };

  const handleEdit = (entry: TimeframeEntry) => {
    setSelectedDate(new Date(entry.date));
    setEditingEntry(entry);
    setModalOpen(true);
  };

  const handleDelete = (entry: TimeframeEntry) => {
    setDeletingEntry(entry);
  };

  const handleModalSubmit = (data: FormValues) => {
    if (editingEntry) {
      updateEntry(
        {
          id: editingEntry.id,
          dto: { projectId: data.projectId, hours: data.hours, description: data.description },
        },
        {
          onSuccess: () => {
            setModalOpen(false);
            toast(TOAST_MESSAGES.TRACKER.ENTRY_UPDATED);
          },
          onError: () => toast({ variant: 'destructive', ...TOAST_MESSAGES.TRACKER.SAVE_FAILED }),
        }
      );
    } else {
      createEntry(
        {
          projectId: data.projectId,
          date: format(selectedDate, 'yyyy-MM-dd'),
          hours: data.hours,
          description: data.description,
        },
        {
          onSuccess: () => {
            setModalOpen(false);
            toast(TOAST_MESSAGES.TRACKER.ENTRY_CREATED);
          },
          onError: () => toast({ variant: 'destructive', ...TOAST_MESSAGES.TRACKER.SAVE_FAILED }),
        }
      );
    }
  };

  const handleDeleteConfirm = () => {
    if (!deletingEntry) return;
    deleteEntry(deletingEntry.id, {
      onSuccess: () => {
        setDeletingEntry(null);
        toast(TOAST_MESSAGES.TRACKER.ENTRY_DELETED);
      },
      onError: () => toast({ variant: 'destructive', ...TOAST_MESSAGES.TRACKER.DELETE_FAILED }),
    });
  };

  const handleCalendarDayClick = (date: Date) => {
    setCalendarSelectedDate(date);

    const clickedWeekStart = startOfWeek(date, { weekStartsOn: 1 });
    const currentWeekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
    const diffMs = clickedWeekStart.getTime() - currentWeekStart.getTime();
    const diffWeeks = Math.round(diffMs / (7 * 24 * 60 * 60 * 1000));
    setWeekOffset(diffWeeks);
  };

  return (
    <div className="p-4 pt-15 lg:p-6">
      <h2 className="font-semibold text-lg">My Weekly Tracker</h2>
      <p className="text-gray-400 text-sm border-b border-gray-100 pb-2 mb-4">
        Here you can see your work week. Add your worked hours each day and easily track your
        productivity.
      </p>
      <div className="flex gap-6">
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setWeekOffset(w => w - 1)}
                className="p-1.5 rounded-sm hover:bg-gray-100 transition-colors cursor-pointer  border"
              >
                <ChevronLeft className="w-5 h-5 text-gray-600" />
              </button>

              <h1 className="text-base md:text-md font-semibold text-gray-800">
                {weekStart.getMonth() === weekEnd.getMonth()
                  ? `${format(weekStart, 'MMMM d')} – ${format(weekEnd, 'd, yyyy')}`
                  : `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d, yyyy')}`}
              </h1>

              <button
                onClick={() => setWeekOffset(w => w + 1)}
                className="p-1.5 rounded-sm hover:bg-gray-100 transition-colors cursor-pointer  border"
              >
                <ChevronRight className="w-5 h-5 text-gray-600" />
              </button>

              <button
                onClick={() => setCalendarOpen(true)}
                className="md:hidden p-1.5 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer ml-1"
              >
                <CalendarIcon className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            <span className="text-sm text-gray-500 font-medium">
              Total for the week:{' '}
              <span className="text-gray-700 font-bold">{totalWeekHours.toFixed(1)}h</span>
            </span>
          </div>
          {weekDays.map(day => (
            <DayBlock
              key={format(day, 'yyyy-MM-dd')}
              date={day}
              entries={getEntriesForDay(day)}
              onTrack={handleTrack}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>

        {calendarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/40 flex items-center justify-center lg:hidden"
            onClick={() => setCalendarOpen(false)}
          >
            <div className="bg-white rounded-sm p-4 shadow-xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-gray-700">Calendar</span>
                <button
                  onClick={() => setCalendarOpen(false)}
                  className="text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <Calendar
                currentDate={baseDate}
                selectedDate={calendarSelectedDate}
                entries={monthEntries}
                onDayClick={date => {
                  handleCalendarDayClick(date);
                  setCalendarOpen(false);
                }}
              />
            </div>
          </div>
        )}

        <div className="hidden md:block shrink-0 pt-0">
          <Calendar
            currentDate={baseDate}
            selectedDate={calendarSelectedDate}
            entries={monthEntries}
            onDayClick={handleCalendarDayClick}
          />
        </div>
      </div>

      <TrackHoursModal
        open={modalOpen}
        date={selectedDate}
        projects={projects}
        editingEntry={editingEntry}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
        isSubmitting={isCreating || isUpdating}
      />

      <DeleteConfirmDialog
        open={!!deletingEntry}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingEntry(null)}
      />
    </div>
  );
}
