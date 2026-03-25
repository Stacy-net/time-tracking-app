import { Check } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

type Props = {
  options: string[];
  selected: string | null;
  onToggle: (value: string | null) => void;
};

export const ToggleFilter = ({ options, selected, onToggle }: Props) => {
  return (
    <div className="p-3 flex flex-col gap-2">
      {options.map(option => (
        <button
          key={option}
          onClick={() => onToggle(selected === option ? null : option)}
          className={cn(
            'w-full flex items-center justify-between px-3 py-2.5 text-sm rounded-md border transition-all',
            selected === option
              ? 'border-gray-400 bg-gray-50 font-medium text-gray-900'
              : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
          )}
        >
          {option}
          {selected === option && <Check className="w-3.5 h-3.5 text-gray-600 shrink-0" />}
        </button>
      ))}
    </div>
  );
};
