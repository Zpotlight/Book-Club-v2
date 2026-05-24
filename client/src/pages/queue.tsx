import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { BookCover } from "@/components/book-cover";
import { StatusBadge } from "@/components/status-badge";
import { AddBookDialog } from "@/components/add-book-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ListOrdered, ArrowRight } from "lucide-react";
import type { Book, Member } from "@shared/schema";

export default function Queue() {
  const { data: books = [], isLoading } = useQuery<Book[]>({
    queryKey: ["/api/books", "upcoming"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/books?status=upcoming");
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
        <Skeleton className="h-8 w-32" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto" data-testid="queue-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Queue</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {books.length} book{books.length !== 1 ? "s" : ""} waiting to be read
          </p>
        </div>
        <AddBookDialog />
      </div>

      {books.length === 0 ? (
        <Card className="border-card-border border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="p-3 rounded-full bg-sky-50 dark:bg-sky-950/30 mb-4">
              <ListOrdered className="size-8 text-sky-400" />
            </div>
            <h3 className="font-semibold text-base mb-1">Queue is empty</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Add a book to get started. Search Open Library or enter details manually.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {books.map((book, index) => (
            <Link key={book.id} href={`/books/${book.id}`}>
              <Card className="book-card cursor-pointer border-card-border hover:shadow-md">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-sm font-bold text-muted-foreground/40 w-6 text-right tabular-nums">
                        {index + 1}
                      </span>
                      <BookCover coverUrl={book.coverUrl} title={book.title} size="sm" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm truncate">{book.title}</h3>
                      {book.author && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{book.author}</p>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        <StatusBadge status="upcoming" />
                        <span className="text-xs text-muted-foreground">
                          Picked by {getMemberName(book.recommendedByMemberId)}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="size-4 text-muted-foreground/30 flex-shrink-0 mt-1" />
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
