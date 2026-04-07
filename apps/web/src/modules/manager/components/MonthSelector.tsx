import { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MonthSelectorProps {
  year: number;
  month: number;
  onChange: (year: number, month: number) => void;
}

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const MONTHS_FULL = [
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
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const isCurrentMonth = year === currentYear && month === currentMonth;

  const [open, setOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(year);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const goBack = () => {
    if (month === 1) onChange(year - 1, 12);
    else onChange(year, month - 1);
  };

  const goForward = () => {
    if (isCurrentMonth) return;
    if (month === 12) onChange(year + 1, 1);
    else onChange(year, month + 1);
  };

  const handleSelect = (m: number) => {
    const isFuture = pickerYear === currentYear && m > currentMonth;
    if (isFuture) return;
    onChange(pickerYear, m);
    setOpen(false);
  };

  return (
    <div className="relative flex items-center gap-1" ref={ref}>
      <button
        onClick={goBack}
        className="p-1.5 rounded-sm hover:bg-gray-100 cursor-pointer text-gray-500"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <button
        onClick={() => {
          setPickerYear(year);
          setOpen(o => !o);
        }}
        className="text-sm font-medium text-gray-700 min-w-[130px] text-center hover:bg-gray-100 rounded-sm px-2 py-1 transition-colors cursor-pointer"
      >
        {MONTHS_FULL[month - 1]} {year}
        <span className="ml-1 text-gray-400 text-xs">▾</span>
      </button>

      <button
        onClick={goForward}
        disabled={isCurrentMonth}
        className={`p-1.5 rounded-sm cursor-pointer ${
          isCurrentMonth ? 'text-gray-300 cursor-not-allowed' : 'text-gray-500 hover:bg-gray-100'
        }`}
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      {open && (
        <div className="absolute top-full right-0 mt-1 z-50 bg-white border border-gray-200 rounded-sm shadow-lg p-3 w-52">
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={() => setPickerYear(y => y - 1)}
              className="p-1 hover:bg-gray-100 rounded-sm cursor-pointer text-gray-500"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-sm font-semibold text-gray-700">{pickerYear}</span>
            <button
              onClick={() => setPickerYear(y => y + 1)}
              disabled={pickerYear >= currentYear}
              className="p-1 hover:bg-gray-100 rounded-sm cursor-pointer text-gray-500 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {MONTHS_SHORT.map((name, i) => {
              const m = i + 1;
              const isFuture = pickerYear === currentYear && m > currentMonth;
              const isSelected = pickerYear === year && m === month;

              return (
                <button
                  key={name}
                  onClick={() => handleSelect(m)}
                  disabled={isFuture}
                  className={`
                    text-xs py-1.5 rounded-sm transition-colors font-medium
                    ${
                      isSelected
                        ? 'bg-brand text-white'
                        : isFuture
                          ? 'text-gray-300 cursor-not-allowed'
                          : 'text-gray-600 hover:bg-gray-100 cursor-pointer'
                    }
                  `}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
