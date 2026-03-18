import {
  startOfMonth,
  endOfMonth,
  endOfWeek,
  eachWeekOfInterval,
  addDays,
  isWeekend,
} from 'date-fns';

export type WeekInfo = {
  weekNumber: number;
  start: Date;
  end: Date;
  workingHours: number;
};

export function getMonthWeeks(year: number, month: number): WeekInfo[] {
  const monthStart = startOfMonth(new Date(year, month - 1));
  const monthEnd = endOfMonth(new Date(year, month - 1));

  const weekStarts = eachWeekOfInterval({ start: monthStart, end: monthEnd }, { weekStartsOn: 1 });

  return weekStarts.map((weekStart, index) => {
    const effectiveStart = weekStart < monthStart ? monthStart : weekStart;
    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
    const effectiveEnd = weekEnd > monthEnd ? monthEnd : weekEnd;

    let workingDays = 0;
    let current = new Date(effectiveStart);

    while (current <= effectiveEnd) {
      if (!isWeekend(current)) {
        workingDays++;
      }
      current = addDays(current, 1);
    }

    return {
      weekNumber: index + 1,
      start: effectiveStart,
      end: effectiveEnd,
      workingHours: workingDays * 8,
    };
  });
}
