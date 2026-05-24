import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookCover } from "@/components/book-cover";
import { AverageScoreDisplay } from "@/components/star-rating";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, CheckCircle2, ListOrdered, Star, ArrowRight } from "lucide-react";
import type { Book } from "@shared/schema";

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<{
    totalBooks: number;
    completedBooks: number;
    currentBook: Book | null;
    upcomingBooks: number;
    averageScore: number | null;
  }>({
    queryKey: ["/api/dashboard"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6 max-w-5xl mx-auto">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto" data-testid="dashboard-page">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Your book club at a glance
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/queue">
          <Card className="book-card cursor-pointer border-card-border hover:shadow-md">
            <CardContent className="pt-5 pb-4 px-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-sky-100 dark:bg-sky-950/40">
                  <ListOrdered className="size-4 text-sky-600 dark:text-sky-400" />
                </div>
              </div>
              <p className="text-2xl font-bold tabular-nums">{stats?.upcomingBooks ?? 0}</p>
              <p className="text-xs font-medium text-muted-foreground mt-0.5">In the Queue</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/current">
          <Card className="book-card cursor-pointer border-card-border hover:shadow-md">
            <CardContent className="pt-5 pb-4 px-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-950/40">
                  <BookOpen className="size-4 text-amber-600 dark:text-amber-400" />
                </div>
              </div>
              <p className="text-2xl font-bold tabular-nums">
                {stats?.currentBook ? "1" : "0"}
              </p>
              <p className="text-xs font-medium text-muted-foreground mt-0.5">Currently Reading</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/completed">
          <Card className="book-card cursor-pointer border-card-border hover:shadow-md">
            <CardContent className="pt-5 pb-4 px-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950/40">
                  <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                </div>
              </div>
              <p className="text-2xl font-bold tabular-nums">{stats?.completedBooks ?? 0}</p>
              <p className="text-xs font-medium text-muted-foreground mt-0.5">Books Completed</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/leaderboard/books">
          <Card className="book-card cursor-pointer border-card-border hover:shadow-md">
            <CardContent className="pt-5 pb-4 px-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-orange-100 dark:bg-orange-950/40">
                  <Star className="size-4 text-orange-600 dark:text-orange-400" />
                </div>
              </div>
              <p className="text-2xl font-bold tabular-nums">
                {stats?.averageScore !== null && stats?.averageScore !== undefined
                  ? stats.averageScore.toFixed(1)
                  : "—"}
              </p>
              <p className="text-xs font-medium text-muted-foreground mt-0.5">Avg. Rating</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Current book spotlight */}
      {stats?.currentBook && (
        <Card className="border-card-border">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Currently Reading</CardTitle>
              <Link href={`/books/${stats.currentBook.id}`}>
                <span className="text-sm font-medium text-primary flex items-center gap-1 hover:underline cursor-pointer">
                  View Details <ArrowRight className="size-3.5" />
                </span>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-start gap-4">
              <BookCover
                coverUrl={stats.currentBook.coverUrl}
                title={stats.currentBook.title}
                size="md"
              />
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-base truncate">{stats.currentBook.title}</h3>
                {stats.currentBook.author && (
                  <p className="text-sm text-muted-foreground mt-0.5">{stats.currentBook.author}</p>
                )}
                <div className="mt-2">
                  <StatusBadge status="current" />
                </div>
                {stats.currentBook.averageScore !== null && (
                  <div className="mt-3">
                    <AverageScoreDisplay score={stats.currentBook.averageScore} size="sm" />
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {!stats?.currentBook && stats?.totalBooks === 0 && (
        <Card className="border-card-border border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="p-3 rounded-full bg-amber-50 dark:bg-amber-950/30 mb-4">
              <BookOpen className="size-8 text-amber-400" />
            </div>
            <h3 className="font-semibold text-base mb-1">No books yet</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Head to the Queue to add your first book and get the club started.
            </p>
            <Link href="/queue">
              <span className="mt-4 text-sm font-medium text-primary hover:underline cursor-pointer flex items-center gap-1">
                Go to Queue <ArrowRight className="size-3.5" />
              </span>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
