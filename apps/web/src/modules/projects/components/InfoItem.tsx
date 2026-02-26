import type { ReactNode } from 'react';

interface InfoItemProps {
  icon: ReactNode;
  label: string;
  value: ReactNode;
}

const InfoItem = ({ icon, label, value }: InfoItemProps) => (
  <div className="flex items-center gap-3">
    <span className="w-5 h-5 flex items-center justify-center text-gray-400">{icon}</span>
    <div className="flex items-center justify-between gap-2">
      <p className="w-20 text-xs text-gray-500">{label}</p>
      <div className="flex-1 text-sm text-gray-700 text-right">{value ?? '—'}</div>
    </div>
  </div>
);

export default InfoItem;
