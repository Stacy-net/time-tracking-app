import { format, isToday, isWeekend, isAfter, startOfDay } from 'date-fns';
import { PencilLine, Trash2, Clock } from 'lucide-react';
import type { TimeframeEntry } from '../types/timeframe.types';

interface DayBlockProps {
  date: Date;
  entries: TimeframeEntry[];
  onTrack: (date: Date) => void;
  onEdit: (entry: TimeframeEntry) => void;
  onDelete: (entry: TimeframeEntry) => void;
}

export default function DayBlock({ date, entries, onTrack, onEdit, onDelete }: DayBlockProps) {
  const totalHours = entries.reduce((sum, e) => sum + Number(e.hours), 0);
  const isWeekendDay = isWeekend(date);
  const isTodayDate = isToday(date);

  const isFutureDay = isAfter(startOfDay(date), startOfDay(new Date()));

  const emptyMessage = isWeekendDay
    ? 'If needed, add your working hours. Thank you for your time and contribution!'
    : 'Please log your working hours for today!';

  return (
    <div
      className={`
      bg-white rounded-sm border overflow-hidden
      ${isTodayDate ? 'border-gray-400' : isWeekendDay ? 'border-dashed border-gray-300' : 'border-gray-200'}
    `}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
        <div className="flex items-center gap-3">
          <span className="text-sm bg-gray-50 border border-gray-200 rounded px-2 py-0.5 text-gray-600 min-w-[3rem] text-center">
            {totalHours.toFixed(1)}
          </span>
          <span className="text-sm font-semibold text-gray-800">
            {format(date, 'EEEE')} | {format(date, 'd MMM')}
          </span>
        </div>

        <button
          onClick={() => onTrack(date)}
          disabled={isFutureDay}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-sm text-xs font-medium transition-colors
          ${
            isFutureDay
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-brand hover:brightness-90 text-white cursor-pointer'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Track hours</span>
          <span className="sm:hidden">Track</span>
        </button>
      </div>

      <div className="px-4 py-3">
        {entries.length === 0 ? (
          <div className="flex items-center gap-4 text-sm text-gray-400">
            <span className="text-sm  min-w-[3rem] text-center">0.0</span>
            <span className="italic">{emptyMessage}</span>
          </div>
        ) : (
          <ul className="flex flex-col gap-2 divide-y divide-gray-100">
            {entries.map(entry => (
              <li key={entry.id} className="flex items-center justify-between gap-3 py-2">
                <div className="flex items-center gap-4 min-w-0">
                  <span className="text-sm  rounded px-2 py-0.5 text-gray-600 min-w-[3rem] text-center shrink-0">
                    {Number(entry.hours).toFixed(1)}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium text-gray-700 truncate">
                      {entry.project.name}
                    </span>
                    <span className="text-xs text-gray-400 truncate">{entry.description}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => onEdit(entry)}
                    disabled={isFutureDay}
                    className="p-2.5 text-gray-400 hover:text-blue-500 transition-colors cursor-pointer rounded-md hover:bg-blue-50"
                  >
                    <PencilLine className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDelete(entry)}
                    disabled={isFutureDay}
                    className="p-2.5 text-gray-400 hover:text-red-500 transition-colors cursor-pointer rounded-md hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
