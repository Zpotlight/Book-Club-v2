import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { AverageScoreDisplay } from "@/components/star-rating";
import { Skeleton } from "@/components/ui/skeleton";
import { BookMarked } from "lucide-react";
import type { BookWormEntry } from "@shared/schema";

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1)
    return (
      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-sm">
        <span className="text-sm font-bold text-white">1</span>
      </div>
    );
  if (rank === 2)
    return (
      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center shadow-sm">
        <span className="text-sm font-bold text-white">2</span>
      </div>
    );
  if (rank === 3)
    return (
      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-600 to-amber-700 flex items-center justify-center shadow-sm">
        <span className="text-sm font-bold text-white">3</span>
      </div>
    );
  return (
    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
      <span className="text-sm font-bold text-muted-foreground">{rank}</span>
    </div>
  );
}

export default function BookWormLeaderboard() {
  const { data: entries = [], isLoading } = useQuery<BookWormEntry[]>({
    queryKey: ["/api/leaderboard/bookworm"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  // Only show members who have at least one completed recommendation
  const activeEntries = entries.filter((e) => e.completedRecommendations > 0);
  const waitingEntries = entries.filter((e) => e.completedRecommendations === 0);

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto" data-testid="bookworm-leaderboard-page">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Book Worm</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Members ranked by the average rating of books they recommended
        </p>
      </div>

      {activeEntries.length === 0 && waitingEntries.length > 0 ? (
        <Card className="border-card-border border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="p-3 rounded-full bg-amber-50 dark:bg-amber-950/30 mb-4">
              <BookMarked className="size-8 text-amber-400" />
            </div>
            <h3 className="font-semibold text-base mb-1">No completed recommendations yet</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Once members have recommended books that are completed and rated, the leaderboard will populate.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Ranked members */}
          <div className="space-y-2">
            {activeEntries.map((entry, index) => (
              <Card key={entry.memberId} className="border-card-border hover:shadow-sm transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <RankBadge rank={index + 1} />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-base">{entry.memberName}</h3>
                      <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground">
                        <span>{entry.completedRecommendations} completed pick{entry.completedRecommendations !== 1 ? "s" : ""}</span>
                        {entry.bestBookTitle && (
                          <span className="truncate">
                            Best: "{entry.bestBookTitle}" ({entry.bestBookScore?.toFixed(1)})
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <AverageScoreDisplay score={entry.averageScore} size="sm" showLabel={false} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Waiting members */}
          {waitingEntries.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/60 mb-2">
                Waiting for completed picks
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {waitingEntries.map((entry) => (
                  <div
                    key={entry.memberId}
                    className="px-3 py-2.5 rounded-lg border border-border text-center"
                  >
                    <span className="text-sm font-medium text-muted-foreground">{entry.memberName}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
