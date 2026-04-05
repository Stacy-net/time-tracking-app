import { Card, CardContent } from '@/shared/components/ui/card';
import { Skeleton } from '@/shared/components/ui/skeleton';

function SkeletonCard() {
  return (
    <Card className="border border-border">
      <CardContent className="p-3 sm:p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <Skeleton className="size-6 rounded-full" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
          <Skeleton className="h-8 w-14" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-2 w-3/4" />
        </div>
        <div className="flex gap-1">
          <Skeleton className="h-5 w-14 rounded" />
          <Skeleton className="h-5 w-16 rounded" />
          <Skeleton className="h-5 w-12 rounded" />
        </div>
      </CardContent>
    </Card>
  );
}

export const ScoringCardsSkeleton: React.FC = () => (
  <div className="space-y-3 my-2 animate-pulse">
    <div className="flex items-center gap-2">
      <Skeleton className="size-4 rounded" />
      <Skeleton className="h-4 w-40" />
    </div>
    <SkeletonCard />
    <SkeletonCard />
    <SkeletonCard />
  </div>
);
