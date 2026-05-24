import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookCover } from "@/components/book-cover";
import { AverageScoreDisplay } from "@/components/star-rating";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, CalendarDays } from "lucide-react";
import type { BookLeaderboardEntry } from "@shared/schema";

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1)
    return (
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-sm">
        <span className="text-xs font-bold text-white">1</span>
      </div>
    );
  if (rank === 2)
    return (
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center shadow-sm">
        <span className="text-xs font-bold text-white">2</span>
      </div>
    );
  if (rank === 3)
    return (
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-600 to-amber-700 flex items-center justify-center shadow-sm">
        <span className="text-xs font-bold text-white">3</span>
      </div>
    );
  return (
    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
      <span className="text-xs font-bold text-muted-foreground">{rank}</span>
    </div>
  );
}

export default function BooksLeaderboard() {
  const { data: entries = [], isLoading } = useQuery<BookLeaderboardEntry[]>({
    queryKey: ["/api/leaderboard/books"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto" data-testid="books-leaderboard-page">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Books Leaderboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Completed books ranked by average rating
        </p>
      </div>

      {entries.length === 0 ? (
        <Card className="border-card-border border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="p-3 rounded-full bg-amber-50 dark:bg-amber-950/30 mb-4">
              <Trophy className="size-8 text-amber-400" />
            </div>
            <h3 className="font-semibold text-base mb-1">No completed books yet</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Complete and rate books to see them ranked here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {entries.map((entry, index) => (
            <Link key={entry.id} href={`/books/${entry.id}`}>
              <Card className="book-card cursor-pointer border-card-border hover:shadow-md">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <RankBadge rank={index + 1} />
                    <BookCover coverUrl={entry.coverUrl} title={entry.title} size="sm" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm truncate">{entry.title}</h3>
                      {entry.author && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{entry.author}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        Picked by {entry.recommenderName} · {entry.ratingsCount} rating{entry.ratingsCount !== 1 ? "s" : ""}
                        {entry.meetingDate && (
                          <span className="inline-flex items-center gap-1 ml-2">
                            <CalendarDays className="size-3" />
                            {new Date(entry.meetingDate + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex-shrink-0">
                      <AverageScoreDisplay score={entry.averageScore} size="sm" showLabel={false} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
