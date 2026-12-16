import { Skeleton } from "@/components/ui/skeleton";

export function PostSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy>
      <div className="flex flex-col gap-5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-11 w-4/5" />
        <Skeleton className="h-11 w-3/5" />
      </div>
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-6" style={{ width: `${95 - ((index * 13) % 30)}%` }} />
        ))}
      </div>
      <Skeleton className="h-10 w-48 self-center rounded-full" />
    </div>
  );
}

export function CommentsSkeleton() {
  return (
    <div className="flex flex-col gap-10" aria-busy>
      <Skeleton className="h-10 w-4/5" />
      <Skeleton className="h-7 w-36" />
      <div className="flex flex-col divide-y">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex gap-4 py-6">
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-5 w-3/5" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
