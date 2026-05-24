import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { BookCover } from "@/components/book-cover";
import { AverageScoreDisplay } from "@/components/star-rating";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, ArrowRight, CalendarDays } from "lucide-react";
import type { Book, Member } from "@shared/schema";

export default function Completed() {
  const { data: books = [], isLoading } = useQuery<Book[]>({
    queryKey: ["/api/books", "completed"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/books?status=completed");
      return res.json();
    },
  });

  const { data: members = [] } = useQuery<Member[]>({
    queryKey: ["/api/members"],
  });

  const getMemberName = (id: number) => members.find((m) => m.id === id)?.name ?? "Unknown";

  if (isLoading) {
    return (
      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto" data-testid="completed-page">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Completed Books</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {books.length} book{books.length !== 1 ? "s" : ""} finished
        </p>
      </div>

      {books.length === 0 ? (
        <Card className="border-card-border border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="p-3 rounded-full bg-emerald-50 dark:bg-emerald-950/30 mb-4">
              <CheckCircle2 className="size-8 text-emerald-400" />
            </div>
            <h3 className="font-semibold text-base mb-1">No completed books yet</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Once the club finishes a book and ratings are entered, it will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {books.map((book) => (
            <Link key={book.id} href={`/books/${book.id}`}>
              <Card className="book-card cursor-pointer border-card-border hover:shadow-md">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <BookCover coverUrl={book.coverUrl} title={book.title} size="sm" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm truncate">{book.title}</h3>
                      {book.author && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{book.author}</p>
                      )}
                      <div className="flex items-center gap-3 mt-2 flex-wrap">
                        <StatusBadge status="completed" />
                        <span className="text-xs text-muted-foreground">
                          Picked by {getMemberName(book.recommendedByMemberId)}
                        </span>
                        {book.meetingDate && (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <CalendarDays className="size-3" />
                            {new Date(book.meetingDate + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <AverageScoreDisplay score={book.averageScore} size="sm" showLabel={false} />
                      <ArrowRight className="size-4 text-muted-foreground/30" />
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
