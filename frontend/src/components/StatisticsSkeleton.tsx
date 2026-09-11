import { Skeleton } from "@/components/ui/skeleton";

export function StatisticsSkeleton() {
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton
            key={index}
            variant="box"
            className="h-28"
          />
        ))}
      </div>

      <div className="mt-8 rounded-3xl bg-card p-6 craft-shadow">
        <Skeleton
          variant="text"
          className="h-6 w-40"
        />
        <Skeleton
          variant="box"
          className="mt-5 h-72"
        />
        <Skeleton
          variant="box"
          className="mt-4 h-48"
        />
      </div>
    </div>
  );
}
