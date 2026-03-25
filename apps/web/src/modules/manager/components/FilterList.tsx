import { Checkbox } from '@/shared/components/ui/checkbox';
import UserAvatar from '@/shared/components/UserAvatar';

type FilterItem = {
  id: string;
  label: string;
  avatar?: string | null;
  color?: string;
};

export const FilterList = ({
  items,
  selected,
  search,
  onToggle,
  emptyText = 'No results found :(',
}: {
  items: FilterItem[];
  selected: string[];
  search: string;
  onToggle: (id: string) => void;
  emptyText?: string;
}) => {
  const filtered = items.filter(item =>
    item.label.toLowerCase().includes(search.trim().toLowerCase())
  );

  if (filtered.length === 0) {
    return <p className="text-sm text-gray-400 text-center py-8">{emptyText}</p>;
  }

  return (
    <>
      {filtered.map(item => (
        <label
          key={item.id}
          className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 cursor-pointer"
        >
          <Checkbox
            checked={selected.includes(item.id)}
            onCheckedChange={() => onToggle(item.id)}
          />
          {item.color && (
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: item.color }}
            />
          )}
          {!item.color && <UserAvatar avatarUrl={item.avatar} name={item.label} size={6} />}
          <span className="text-sm">{item.label}</span>
        </label>
      ))}
    </>
  );
};
