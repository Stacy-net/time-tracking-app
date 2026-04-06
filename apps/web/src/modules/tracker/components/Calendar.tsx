import { useState, useEffect } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  isToday,
  subMonths,
  addMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTimeframeEntries } from '../hooks/useTimeframeEntries';

interface CalendarProps {
  currentDate: Date;
  selectedDate: Date;
  onDayClick: (date: Date) => void;
}

function getDotColor(hours: number): string | null {
  if (hours === 0) return null;
  if (hours < 8) return 'bg-yellow-400';
  if (hours <= 9) return 'bg-brand';
  return 'bg-red-500';
}

export default function Calendar({ currentDate, selectedDate, onDayClick }: CalendarProps) {
  const [displayMonth, setDisplayMonth] = useState(currentDate);

  const monthStart = startOfMonth(displayMonth);
  const monthEnd = endOfMonth(displayMonth);

  const { data: entries = [] } = useTimeframeEntries(
    startOfMonth(displayMonth),
    endOfMonth(displayMonth)
  );

  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 }); // починаємо з понеділка
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const hoursPerDay: Record<string, number> = {};
  entries.forEach(entry => {
    const key = entry.date.split('T')[0]; // '2026-02-10'
    hoursPerDay[key] = (hoursPerDay[key] ?? 0) + Number(entry.hours);
  });

  useEffect(() => {
    setDisplayMonth(currentDate);
  }, [currentDate]);

  return (
    <div className="bg-white rounded-sm border border-gray-200 p-4 w-64">
      <div className="flex items-center justify-between mb-3 py-3 pt-0 border-b border-gray-100">
        <h3 className="text-sm  font-semibold text-gray-700 text-center">
          {format(displayMonth, 'MMMM yyyy')}
        </h3>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setDisplayMonth(m => subMonths(m, 1))}
            className="p-1 rounded hover:bg-gray-100 transition-colors cursor-pointer border"
          >
            <ChevronLeft className="w-4 h-4 text-gray-500" />
          </button>
          <button
            onClick={() => setDisplayMonth(m => addMonths(m, 1))}
            className="p-1 rounded hover:bg-gray-100 transition-colors cursor-pointer  border"
          >
            <ChevronRight className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 mb-1">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(day => (
          <div key={day} className="text-center text-xs text-gray-400 font-medium py-1">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {calendarDays.map(day => {
          const dateKey = format(day, 'yyyy-MM-dd');
          const hours = hoursPerDay[dateKey] ?? 0;
          const dotColor = getDotColor(hours);
          const isCurrentMonth = isSameMonth(day, displayMonth);
          const isSelected = isSameDay(day, selectedDate);
          const isTodayDate = isToday(day);

          return (
            <button
              key={dateKey}
              onClick={() => onDayClick(day)}
              className={`
                relative flex flex-col items-center justify-center 
                w-8 h-8 mx-auto rounded-full text-xs transition-colors
                ${!isCurrentMonth ? 'text-gray-300' : 'text-gray-700 hover:bg-gray-200'}
                ${isSelected ? 'bg-brand text-white' : ''}
                ${isTodayDate && !isSelected ? 'font-bold border border-brand' : ''}
              `}
            >
              {format(day, 'd')}

              {dotColor && (isCurrentMonth || hours > 0) && (
                <span
                  className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${dotColor}`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
