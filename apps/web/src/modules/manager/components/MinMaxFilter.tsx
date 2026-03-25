import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/lib/utils';
import { formatHours } from '../utils/filter';

type Props = {
  values: number[];
  min: number | null;
  max: number | null;
  onChange: (min: number | null, max: number | null) => void;
};

type Mode = 'min' | 'max';

export const MinMaxFilter = ({ values, min, max, onChange }: Props) => {
  const [mode, setMode] = useState<Mode>('min');

  const handleSelect = (value: number) => {
    if (mode === 'min') {
      if (max !== null && value > max) return;
      onChange(value, max);
    } else {
      if (min !== null && value < min) return;
      onChange(min, value);
    }
  };

  const isDisabled = (val: number) => {
    if (mode === 'min' && max !== null && val > max) return true;
    if (mode === 'max' && min !== null && val < min) return true;
    return false;
  };

  return (
    <div className="flex flex-col">
      <div className="flex justify-center gap-2 sticky top-0 bg-white z-10 border-b border-gray-100 py-2">
        <Button
          variant={mode === 'min' ? 'default' : 'outline'}
          size="sm"
          className="px-3 min-w-[90px]"
          onClick={() => setMode('min')}
        >
          {min !== null ? `Min: ${formatHours(min)}` : 'Minimum'}
        </Button>
        <Button
          variant={mode === 'max' ? 'default' : 'outline'}
          size="sm"
          className="px-3 min-w-[90px]"
          onClick={() => setMode('max')}
        >
          {max !== null ? `Max: ${formatHours(max)}` : 'Maximum'}
        </Button>
      </div>

      <div className="overflow-y-auto">
        {values.map(val => {
          const isMin = val === min;
          const isMax = val === max;
          const isSelected = (mode === 'min' && isMin) || (mode === 'max' && isMax);
          const isInRange = (min === null || val >= min) && (max === null || val <= max);

          return (
            <button
              key={val}
              onClick={() => handleSelect(val)}
              className={cn(
                'w-full text-left px-3 py-1.5 text-sm rounded hover:bg-gray-50 flex items-center gap-2',
                !isDisabled(val) && 'hover:bg-gray-50',
                isSelected && 'bg-gray-100 font-medium',
                isInRange && !isSelected && !isDisabled(val) && 'text-gray-900',
                (isDisabled(val) || !isInRange) && 'text-gray-400'
              )}
            >
              <span
                className={cn(
                  'w-1 h-4 rounded-full shrink-0',
                  (isMin || isMax) && 'bg-blue-500',
                  isInRange && !isMin && !isMax && 'bg-blue-200',
                  !isInRange && 'bg-transparent'
                )}
              />
              {formatHours(val)}
            </button>
          );
        })}
      </div>

      {(min !== null || max !== null) && (
        <div className='sticky bottom-0 bg-white p-2"'>
          <button
            onClick={() => onChange(null, null)}
            className="text-xs text-gray-400 hover:text-gray-600 text-left px-1"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
};
