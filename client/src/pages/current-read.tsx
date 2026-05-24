import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { BookCover } from "@/components/book-cover";
import { AverageScoreDisplay } from "@/components/star-rating";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, ArrowRight } from "lucide-react";
import type { Book, Member } from "@shared/schema";

export default function CurrentRead() {
  const { data: books = [], isLoading } = useQuery<Book[]>({
    queryKey: ["/api/books", "current"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/books?status=current");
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
        <Skeleton className="h-40 rounded-xl" />
      </div>
    );
  }

  const currentBook = books[0];

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto" data-testid="current-read-page">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Current Read</h1>
        <p className="text-sm text-muted-foreground mt-1">
          What the club is reading right now
        </p>
      </div>

      {!currentBook ? (
        <Card className="border-card-border border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="p-3 rounded-full bg-amber-50 dark:bg-amber-950/30 mb-4">
              <BookOpen className="size-8 text-amber-400" />
            </div>
            <h3 className="font-semibold text-base mb-1">Nothing being read yet</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Move a book from the Queue to "Current Read" to start tracking it here.
            </p>
            <Link href="/queue">
              <span className="mt-4 text-sm font-medium text-primary hover:underline cursor-pointer flex items-center gap-1">
                Go to Queue <ArrowRight className="size-3.5" />
              </span>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Link href={`/books/${currentBook.id}`}>
          <Card className="book-card cursor-pointer border-card-border hover:shadow-md">
            <CardContent className="p-6">
              <div className="flex items-start gap-5">
                <BookCover coverUrl={currentBook.coverUrl} title={currentBook.title} size="lg" />
                <div className="flex-1 min-w-0">
                  <StatusBadge status="current" className="mb-3" />
                  <h2 className="font-bold text-lg">{currentBook.title}</h2>
                  {currentBook.author && (
                    <p className="text-sm text-muted-foreground mt-1">{currentBook.author}</p>
                  )}
                  <p className="text-sm text-muted-foreground mt-2">
                    Picked by <span className="font-medium text-foreground">{getMemberName(currentBook.recommendedByMemberId)}</span>
                  </p>
                  {currentBook.synopsis && (
                    <p className="text-sm text-muted-foreground mt-3 line-clamp-3">
                      {currentBook.synopsis}
                    </p>
                  )}
                  {currentBook.averageScore !== null && (
                    <div className="mt-4">
                      <AverageScoreDisplay score={currentBook.averageScore} size="md" />
                    </div>
                  )}
                  <div className="mt-4 flex items-center gap-1 text-sm font-medium text-primary">
                    View Details & Score <ArrowRight className="size-3.5" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      )}
    </div>
  );
}
