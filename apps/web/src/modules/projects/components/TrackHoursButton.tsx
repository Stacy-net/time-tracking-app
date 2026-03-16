import { Clock } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/shared/components/ui/tooltip';
import { getStatusLabel } from '../utils/project.utils';
import type { ProjectStatus } from '../types/projects.type';

interface TrackHoursButtonProps {
  status: ProjectStatus;
  onClick?: () => void;
}

const isTrackingAvailable = (status: ProjectStatus) => status === 'IN_PROGRESS';

const TrackHoursButton = ({ status, onClick }: TrackHoursButtonProps) => {
  const trackingAvailable = isTrackingAvailable(status);

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            disabled={!trackingAvailable}
            onClick={onClick}
            className={`flex items-center gap-1 px-2 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              trackingAvailable
                ? 'bg-brand text-white hover:bg-brand-dark'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            <Clock className="w-4 h-4" /> Track hours
          </button>
        </TooltipTrigger>
        {!trackingAvailable && (
          <TooltipContent>
            <p>Tracking is not available for projects with status {getStatusLabel(status)}</p>
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );
};

export default TrackHoursButton;
