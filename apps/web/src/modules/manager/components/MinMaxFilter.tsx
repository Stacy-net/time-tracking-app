import { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/lib/utils';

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
    if (mode === 'min') onChange(value, max);
    else onChange(min, value);
  };

  const formatNumber = (value: number) => {
    return value.toLocaleString(undefined, {
      maximumFractionDigits: 2,
    });
  };

  return (
    <div className="flex flex-col max-h-[480px]">
      <div className="flex justify-center gap-2 sticky top-0 bg-white z-10">
        <Button
          variant={mode === 'min' ? 'default' : 'outline'}
          size="sm"
          className="px-3 min-w-[90px]"
          onClick={() => setMode('min')}
        >
          {min !== null ? `Min: ${formatNumber(min)}` : 'Minimum'}
        </Button>
        <Button
          variant={mode === 'max' ? 'default' : 'outline'}
          size="sm"
          className="px-3 min-w-[90px]"
          onClick={() => setMode('max')}
        >
          {max !== null ? `Max: ${formatNumber(max)}` : 'Maximum'}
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
                isSelected && 'bg-gray-100 font-medium',
                isInRange && !isSelected && 'text-gray-900',
                !isInRange && 'text-gray-400'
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
              {formatNumber(val)}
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
