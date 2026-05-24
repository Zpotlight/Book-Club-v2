import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useRoute, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookCover } from "@/components/book-cover";
import { StarRating, AverageScoreDisplay } from "@/components/star-rating";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Save, Loader2, Trash2, CalendarDays } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";
import { useCurrentUser } from "@/lib/user-context";
import type { BookWithDetails } from "@shared/schema";

export default function BookDetails() {
  const [, params] = useRoute("/books/:id");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { currentUserId } = useCurrentUser();
  const bookId = params?.id ? parseInt(params.id) : null;

  const { data: book, isLoading } = useQuery<BookWithDetails>({
    queryKey: ["/api/books", bookId],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/books/${bookId}`);
      return res.json();
    },
    enabled: bookId !== null,
  });

  // Local score state
  const [scores, setScores] = useState<Record<number, number | null>>({});
  const [hasChanges, setHasChanges] = useState(false);

  // Sync scores from server
  useEffect(() => {
    if (book?.ratings) {
      const scoreMap: Record<number, number | null> = {};
      book.ratings.forEach((r) => {
        scoreMap[r.memberId] = r.score;
      });
      setScores(scoreMap);
      setHasChanges(false);
    }
  }, [book]);

  const updateScoreMutation = useMutation({
    mutationFn: async (ratingsData: { memberId: number; score: number | null }[]) => {
      const res = await apiRequest("POST", `/api/books/${bookId}/ratings`, ratingsData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books", bookId] });
      queryClient.invalidateQueries({ queryKey: ["/api/books"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/leaderboard"] });
      toast({ title: "Scores saved", description: "Ratings have been updated." });
      setHasChanges(false);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save scores.", variant: "destructive" });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (status: string) => {
      const res = await apiRequest("PATCH", `/api/books/${bookId}`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books", bookId] });
      queryClient.invalidateQueries({ queryKey: ["/api/books"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Status updated" });
    },
  });

  const updateMeetingDateMutation = useMutation({
    mutationFn: async (meetingDate: string | null) => {
      const res = await apiRequest("PATCH", `/api/books/${bookId}`, { meetingDate });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books", bookId] });
      queryClient.invalidateQueries({ queryKey: ["/api/books"] });
      queryClient.invalidateQueries({ queryKey: ["/api/leaderboard"] });
      toast({ title: "Meeting date updated" });
    },
  });

  const deleteBookMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/books/${bookId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Book deleted" });
      navigate("/queue");
    },
  });

  const handleScoreChange = (memberId: number, score: number | null) => {
    setScores((prev) => ({ ...prev, [memberId]: score }));
    setHasChanges(true);
  };

  const handleSaveScores = () => {
    const ratingsData = Object.entries(scores).map(([memberId, score]) => ({
      memberId: parseInt(memberId),
      score,
    }));
    updateScoreMutation.mutate(ratingsData);
  };

  // Calculate live average from local scores
  const liveAverage = (() => {
    const validScores = Object.values(scores).filter((s): s is number => s !== null);
    if (validScores.length === 0) return null;
    return validScores.reduce((a, b) => a + b, 0) / validScores.length;
  })();

  if (isLoading || !book) {
    return (
      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-6 w-24" />
        <div className="flex gap-5">
          <Skeleton className="w-32 h-48 rounded-lg" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto" data-testid="book-details-page">
      {/* Back nav */}
      <Link href={book.status === "upcoming" ? "/queue" : book.status === "current" ? "/current" : "/completed"}>
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer transition-colors">
          <ArrowLeft className="size-4" />
          Back
        </span>
      </Link>

      {/* Book header */}
      <div className="flex flex-col sm:flex-row items-start gap-5">
        <BookCover coverUrl={book.coverUrl} title={book.title} size="lg" />
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold tracking-tight">{book.title}</h1>
          {book.author && (
            <p className="text-base text-muted-foreground mt-1">{book.author}</p>
          )}
          <p className="text-sm text-muted-foreground mt-2">
            Picked by <span className="font-medium text-foreground">{book.recommender.name}</span>
          </p>

          {/* Status selector */}
          <div className="flex items-center gap-3 mt-4">
            <Select
              value={book.status}
              onValueChange={(v) => updateStatusMutation.mutate(v)}
              disabled={updateStatusMutation.isPending}
            >
              <SelectTrigger className="w-44" data-testid="select-book-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="current">Current Read</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                  <Trash2 className="size-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this book?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently remove "{book.title}" and all its ratings.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => deleteBookMutation.mutate()}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>

          {/* Meeting date */}
          <div className="flex items-center gap-2 mt-3">
            <CalendarDays className="size-4 text-muted-foreground flex-shrink-0" />
            <Input
              type="date"
              value={book.meetingDate ?? ""}
              onChange={(e) => {
                const val = e.target.value || null;
                updateMeetingDateMutation.mutate(val);
              }}
              className="w-44 h-9 text-sm"
              data-testid="input-meeting-date"
              placeholder="Meeting date"
            />
            {book.meetingDate && (
              <button
                onClick={() => updateMeetingDateMutation.mutate(null)}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Clear
              </button>
            )}
          </div>

          {/* Live average */}
          <div className="mt-4">
            <AverageScoreDisplay score={liveAverage} size="lg" />
          </div>
        </div>
      </div>

      {/* Synopsis */}
      {book.synopsis && (
        <Card className="border-card-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Synopsis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-foreground/80">{book.synopsis}</p>
          </CardContent>
        </Card>
      )}

      {/* Genres */}
      {book.genresOrSubjects && (
        <div className="flex flex-wrap gap-1.5">
          {book.genresOrSubjects.split(",").map((g, i) => (
            <span
              key={i}
              className="px-2.5 py-1 text-xs font-medium rounded-full bg-accent text-accent-foreground"
            >
              {g.trim()}
            </span>
          ))}
        </div>
      )}

      {/* Scoring section */}
      <Card className="border-card-border" data-testid="scoring-section">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold">Member Ratings</CardTitle>
            <Button
              onClick={handleSaveScores}
              disabled={!hasChanges || updateScoreMutation.isPending}
              size="sm"
              className="gap-2"
              data-testid="button-save-scores"
            >
              {updateScoreMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Save Scores
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {book.ratings.map((rating) => {
              const isYou = rating.memberId === currentUserId;
              return (
                <div
                  key={rating.memberId}
                  className={`flex items-center justify-between py-3 px-3 rounded-lg transition-colors ${
                    isYou ? "bg-primary/5 ring-1 ring-primary/15" : "hover:bg-accent/30"
                  }`}
                  data-testid={`rating-row-${rating.member.name.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/40 dark:to-orange-900/40 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                        {rating.member.name.charAt(0)}
                      </span>
                    </div>
                    <span className="text-sm font-medium whitespace-nowrap">{rating.member.name}</span>
                    {isYou && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground tracking-wide">
                        YOU
                      </span>
                    )}
                  </div>
                  <StarRating
                    score={scores[rating.memberId] ?? null}
                    size="md"
                    interactive={isYou}
                    onSelect={isYou ? (score) => handleScoreChange(rating.memberId, score) : undefined}
                    showLabel
                  />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
