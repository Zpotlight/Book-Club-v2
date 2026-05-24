import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BookCover } from "@/components/book-cover";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Search, Loader2, BookOpen, X } from "lucide-react";
import { getOpenLibraryCoverUrl } from "@/lib/constants";
import type { Member } from "@shared/schema";

interface AddBookDialogProps {
  children?: React.ReactNode;
}

interface OpenLibraryResult {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  subject?: string[];
}

export function AddBookDialog({ children }: AddBookDialogProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  // Form state
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [genres, setGenres] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [openLibraryKey, setOpenLibraryKey] = useState("");
  const [recommendedBy, setRecommendedBy] = useState("");

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<OpenLibraryResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [showSearch, setShowSearch] = useState(true);

  const { data: members = [] } = useQuery<Member[]>({
    queryKey: ["/api/members"],
  });

  const createBookMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/books", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Book added", description: `"${title}" has been added to the queue.` });
      resetForm();
      setOpen(false);
    },
    onError: (error: any) => {
      const msg = error?.message || "Failed to add book";
      toast({ title: "Error", description: msg, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setTitle("");
    setAuthor("");
    setSynopsis("");
    setGenres("");
    setCoverUrl("");
    setOpenLibraryKey("");
    setRecommendedBy("");
    setSearchQuery("");
    setSearchResults([]);
    setHasSearched(false);
    setShowSearch(true);
  };

  const handleSearch = useCallback(async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setIsSearching(true);
    setHasSearched(true);
    try {
      const res = await apiRequest("GET", `/api/openlibrary/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setSearchResults(data.docs ?? []);
    } catch {
      toast({ title: "Search failed", description: "Could not reach Open Library.", variant: "destructive" });
    } finally {
      setIsSearching(false);
    }
  }, [searchQuery, toast]);

  const selectResult = useCallback(
    async (result: OpenLibraryResult) => {
      setTitle(result.title);
      setAuthor(result.author_name?.join(", ") ?? "");
      const covUrl = result.cover_i
        ? getOpenLibraryCoverUrl(result.cover_i, "L")
        : null;
      setCoverUrl(covUrl ?? "");
      setOpenLibraryKey(result.key);
      if (result.subject) {
        setGenres(result.subject.slice(0, 5).join(", "));
      }
      setShowSearch(false);

      // Try to fetch synopsis from work details
      const workKey = result.key.replace("/works/", "");
      try {
        const res = await apiRequest("GET", `/api/openlibrary/work/${workKey}`);
        const work = await res.json();
        if (work.description) {
          const desc =
            typeof work.description === "string"
              ? work.description
              : work.description.value ?? "";
          setSynopsis(desc.slice(0, 500));
        }
      } catch {
        // Fine if this fails
      }
    },
    []
  );

  const handleSubmit = () => {
    if (!title.trim()) {
      toast({ title: "Title required", description: "Please enter a book title.", variant: "destructive" });
      return;
    }
    if (!recommendedBy) {
      toast({ title: "Recommender required", description: "Please select who recommended this book.", variant: "destructive" });
      return;
    }
    createBookMutation.mutate({
      title: title.trim(),
      author: author.trim() || null,
      synopsis: synopsis.trim() || null,
      genresOrSubjects: genres.trim() || null,
      coverUrl: coverUrl.trim() || null,
      openLibraryKey: openLibraryKey || null,
      recommendedByMemberId: parseInt(recommendedBy),
      status: "upcoming",
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
      <DialogTrigger asChild>
        {children ?? (
          <Button data-testid="button-add-book" className="gap-2">
            <Plus className="size-4" />
            Add Book
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Add a Book</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          {/* Open Library search */}
          {showSearch && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Search Open Library</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Search by title or author..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  data-testid="input-search-books"
                />
                <Button
                  variant="secondary"
                  onClick={handleSearch}
                  disabled={isSearching || !searchQuery.trim()}
                  data-testid="button-search-books"
                >
                  {isSearching ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
                </Button>
              </div>

              {/* Results */}
              {isSearching && (
                <div className="space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex gap-3 p-3 rounded-lg border border-border">
                      <Skeleton className="w-10 h-14 rounded" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!isSearching && searchResults.length > 0 && (
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {searchResults.map((result) => (
                    <button
                      key={result.key}
                      type="button"
                      onClick={() => selectResult(result)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-lg border border-border hover:bg-accent transition-colors text-left"
                      data-testid={`search-result-${result.key}`}
                    >
                      <div className="w-10 h-14 rounded overflow-hidden bg-muted flex-shrink-0">
                        {result.cover_i ? (
                          <img
                            src={getOpenLibraryCoverUrl(result.cover_i, "S")!}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <BookOpen className="size-4 text-muted-foreground/40" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{result.title}</p>
                        {result.author_name && (
                          <p className="text-xs text-muted-foreground truncate">
                            {result.author_name.join(", ")}
                          </p>
                        )}
                        {result.first_publish_year && (
                          <p className="text-xs text-muted-foreground/60">
                            {result.first_publish_year}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {!isSearching && hasSearched && searchResults.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No results found. You can enter details manually below.
                </p>
              )}

              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="flex-1 h-px bg-border" />
                <span>or enter manually</span>
                <div className="flex-1 h-px bg-border" />
              </div>
            </div>
          )}

          {/* Selected book indicator */}
          {!showSearch && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-accent/50 border border-border">
              <div className="flex items-center gap-3">
                <BookCover coverUrl={coverUrl} title={title} size="sm" />
                <div>
                  <p className="text-sm font-medium">{title}</p>
                  {author && <p className="text-xs text-muted-foreground">{author}</p>}
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { resetForm(); setShowSearch(true); }}
              >
                <X className="size-4" />
              </Button>
            </div>
          )}

          {/* Manual fields */}
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="title" className="text-sm font-medium">Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Book title"
                data-testid="input-book-title"
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="author" className="text-sm font-medium">Author</Label>
              <Input
                id="author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author name (optional)"
                data-testid="input-book-author"
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="recommended-by" className="text-sm font-medium">Recommended By</Label>
              <Select value={recommendedBy} onValueChange={setRecommendedBy}>
                <SelectTrigger data-testid="select-recommended-by">
                  <SelectValue placeholder="Select member..." />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id.toString()}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="synopsis" className="text-sm font-medium">Synopsis</Label>
              <Textarea
                id="synopsis"
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Brief description (optional)"
                rows={3}
                data-testid="input-book-synopsis"
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="genres" className="text-sm font-medium">Genres / Subjects</Label>
              <Input
                id="genres"
                value={genres}
                onChange={(e) => setGenres(e.target.value)}
                placeholder="e.g. Fiction, Mystery, Thriller"
                data-testid="input-book-genres"
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="coverUrl" className="text-sm font-medium">Cover Image URL</Label>
              <Input
                id="coverUrl"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="https://..."
                data-testid="input-book-cover-url"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => { setOpen(false); resetForm(); }}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createBookMutation.isPending}
              data-testid="button-submit-book"
            >
              {createBookMutation.isPending && <Loader2 className="size-4 animate-spin mr-2" />}
              Add to Queue
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
