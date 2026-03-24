import { X } from 'lucide-react';

export const FilterChip = ({
  icon,
  label,
  onRemove,
}: {
  icon?: React.ReactNode;
  label: string;
  onRemove: () => void;
}) => (
  <div className="flex items-center gap-1 text-sm border bg-gray-50 border-gray-200 rounded-sm px-2 py-1">
    <span className="text-gray-500">{icon}</span>
    <span>{label}</span>
    <button onClick={onRemove} className="ml-1 hover:text-gray-500">
      <X className="w-3 h-3" />
    </button>
  </div>
);
