import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MonthSelectorProps {
  year: number;
  month: number;
  onChange: (year: number, month: number) => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MonthSelector = ({ year, month, onChange }: MonthSelectorProps) => {
  const goBack = () => {
    if (month === 1) onChange(year - 1, 12);
    else onChange(year, month - 1);
  };

  const goForward = () => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    // Don't allow going past current month
    if (year === currentYear && month >= currentMonth) return;
    if (year > currentYear) return;

    if (month === 12) onChange(year + 1, 1);
    else onChange(year, month + 1);
  };

  const now = new Date();
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;

  return (
    <div className="flex items-center gap-1">
      <button
        onClick={goBack}
        className="p-1.5 rounded-sm hover:bg-gray-100 cursor-pointer text-gray-500"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <span className="text-sm font-medium text-gray-700 min-w-[130px] text-center">
        {MONTH_NAMES[month - 1]} {year}
      </span>

      <button
        onClick={goForward}
        disabled={isCurrentMonth}
        className={`p-1.5 rounded-sm cursor-pointer ${
          isCurrentMonth ? 'text-gray-300 cursor-not-allowed' : 'text-gray-500 hover:bg-gray-100'
        }`}
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
};
