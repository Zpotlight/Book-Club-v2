import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, and, desc, asc } from "drizzle-orm";
import { mkdirSync, existsSync } from "node:fs";
import { dirname } from "node:path";
import {
  members,
  books,
  ratings,
  type Member,
  type Book,
  type InsertBook,
  type Rating,
  type InsertRating,
  type BookWithDetails,
  type MemberWithStats,
  type BookLeaderboardEntry,
  type BookWormEntry,
} from "@shared/schema";

const dbPath = process.env.DATABASE_PATH || "data.db";

// Ensure parent directory exists before opening the database.
// This handles the case where DATABASE_PATH points to a mounted volume
// like /data/bookclub.db on first run when /data is empty.
const dbDir = dirname(dbPath);
if (dbDir && dbDir !== "." && !existsSync(dbDir)) {
  try {
    mkdirSync(dbDir, { recursive: true });
  } catch (err) {
    console.error(`Failed to create database directory ${dbDir}:`, err);
  }
}

console.log(`[storage] Opening database at: ${dbPath}`);
const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
export const db = drizzle(sqlite);

// Seed members
function seedMembers() {
  const existing = db.select().from(members).all();
  if (existing.length === 0) {
    const memberNames = ["Rachel", "Catherine", "Vicky", "Sarah", "Jane L", "Jane M", "Elaine", "Kirsty"];
    memberNames.forEach((name, index) => {
      db.insert(members).values({ name, active: true, displayOrder: index + 1 }).run();
    });
  }
}

seedMembers();

export interface IStorage {
  // Members
  getMembers(): Member[];
  getMember(id: number): Member | undefined;
  getMembersWithStats(): MemberWithStats[];

  // Books
  getBooks(): Book[];
  getBooksByStatus(status: string): Book[];
  getBook(id: number): Book | undefined;
  getBookWithDetails(id: number): BookWithDetails | undefined;
  createBook(data: InsertBook): Book;
  updateBook(id: number, data: Partial<Book>): Book | undefined;
  deleteBook(id: number): void;
  checkDuplicateBook(title: string, author: string | null, excludeId?: number): boolean;

  // Ratings
  getRatingsForBook(bookId: number): (Rating & { member: Member })[];
  upsertRating(data: InsertRating): Rating;
  upsertRatings(bookId: number, ratingsData: { memberId: number; score: number | null }[]): void;

  // Leaderboards
  getBooksLeaderboard(): BookLeaderboardEntry[];
  getBookWormLeaderboard(): BookWormEntry[];

  // Stats
  getDashboardStats(): {
    totalBooks: number;
    completedBooks: number;
    currentBook: Book | null;
    upcomingBooks: number;
    averageScore: number | null;
  };
}

export class DatabaseStorage implements IStorage {
  // Members
  getMembers(): Member[] {
    return db.select().from(members).orderBy(asc(members.displayOrder)).all();
  }

  getMember(id: number): Member | undefined {
    return db.select().from(members).where(eq(members.id, id)).get();
  }

  getMembersWithStats(): MemberWithStats[] {
    const allMembers = this.getMembers();
    const allBooks = db.select().from(books).all();

    return allMembers.map((member) => {
      const recommended = allBooks.filter((b) => b.recommendedByMemberId === member.id);
      const completedRecs = recommended.filter((b) => b.status === "completed");
      const completedRecScores = completedRecs
        .map((b) => b.averageScore)
        .filter((s): s is number => s !== null);

      return {
        ...member,
        booksRecommended: recommended.length,
        completedRecommendations: completedRecs.length,
        averageRecommendationScore:
          completedRecScores.length > 0
            ? completedRecScores.reduce((a, b) => a + b, 0) / completedRecScores.length
            : null,
      };
    });
  }

  // Books
  getBooks(): Book[] {
    return db.select().from(books).orderBy(desc(books.createdAt)).all();
  }

  getBooksByStatus(status: string): Book[] {
    return db
      .select()
      .from(books)
      .where(eq(books.status, status as any))
      .orderBy(asc(books.createdAt))
      .all();
  }

  getBook(id: number): Book | undefined {
    return db.select().from(books).where(eq(books.id, id)).get();
  }

  getBookWithDetails(id: number): BookWithDetails | undefined {
    const book = this.getBook(id);
    if (!book) return undefined;

    const recommender = this.getMember(book.recommendedByMemberId);
    if (!recommender) return undefined;

    const bookRatings = this.getRatingsForBook(id);

    return {
      ...book,
      recommender,
      ratings: bookRatings,
    };
  }

  createBook(data: InsertBook): Book {
    const now = new Date().toISOString();
    const result = db
      .insert(books)
      .values({
        ...data,
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();

    // Create empty rating entries for all members
    const allMembers = this.getMembers();
    allMembers.forEach((member) => {
      db.insert(ratings)
        .values({
          bookId: result.id,
          memberId: member.id,
          score: null,
          createdAt: now,
          updatedAt: now,
        })
        .run();
    });

    return result;
  }

  updateBook(id: number, data: Partial<Book>): Book | undefined {
    const now = new Date().toISOString();
    const updateData: any = { ...data, updatedAt: now };

    if (data.status === "completed" && !data.completedAt) {
      updateData.completedAt = now;
    }

    return db.update(books).set(updateData).where(eq(books.id, id)).returning().get();
  }

  deleteBook(id: number): void {
    db.delete(ratings).where(eq(ratings.bookId, id)).run();
    db.delete(books).where(eq(books.id, id)).run();
  }

  checkDuplicateBook(title: string, author: string | null, excludeId?: number): boolean {
    const normalizedTitle = title.trim().toLowerCase();
    const normalizedAuthor = author ? author.trim().toLowerCase() : null;

    const allBooks = db.select().from(books).all();
    return allBooks.some((book) => {
      if (excludeId && book.id === excludeId) return false;
      const bookTitle = book.title.trim().toLowerCase();
      const bookAuthor = book.author ? book.author.trim().toLowerCase() : null;
      return bookTitle === normalizedTitle && bookAuthor === normalizedAuthor;
    });
  }

  // Ratings
  getRatingsForBook(bookId: number): (Rating & { member: Member })[] {
    const bookRatings = db
      .select()
      .from(ratings)
      .where(eq(ratings.bookId, bookId))
      .all();

    const allMembers = this.getMembers();

    return bookRatings
      .map((rating) => {
        const member = allMembers.find((m) => m.id === rating.memberId);
        if (!member) return null;
        return { ...rating, member };
      })
      .filter((r): r is Rating & { member: Member } => r !== null)
      .sort((a, b) => a.member.displayOrder - b.member.displayOrder);
  }

  upsertRating(data: InsertRating): Rating {
    const now = new Date().toISOString();
    const existing = db
      .select()
      .from(ratings)
      .where(and(eq(ratings.bookId, data.bookId), eq(ratings.memberId, data.memberId)))
      .get();

    if (existing) {
      return db
        .update(ratings)
        .set({ score: data.score, updatedAt: now })
        .where(eq(ratings.id, existing.id))
        .returning()
        .get();
    }

    return db
      .insert(ratings)
      .values({ ...data, createdAt: now, updatedAt: now })
      .returning()
      .get();
  }

  upsertRatings(bookId: number, ratingsData: { memberId: number; score: number | null }[]): void {
    ratingsData.forEach(({ memberId, score }) => {
      this.upsertRating({ bookId, memberId, score });
    });

    // Recalculate average
    const bookRatings = db
      .select()
      .from(ratings)
      .where(eq(ratings.bookId, bookId))
      .all();

    const validScores = bookRatings
      .map((r) => r.score)
      .filter((s): s is number => s !== null);

    const average =
      validScores.length > 0
        ? validScores.reduce((a, b) => a + b, 0) / validScores.length
        : null;

    db.update(books)
      .set({ averageScore: average, updatedAt: new Date().toISOString() })
      .where(eq(books.id, bookId))
      .run();
  }

  // Leaderboards
  getBooksLeaderboard(): BookLeaderboardEntry[] {
    const completedBooks = db
      .select()
      .from(books)
      .where(eq(books.status, "completed"))
      .all();

    const allMembers = this.getMembers();
    const allRatings = db.select().from(ratings).all();

    const entries: BookLeaderboardEntry[] = completedBooks.map((book) => {
      const recommender = allMembers.find((m) => m.id === book.recommendedByMemberId);
      const bookRatings = allRatings.filter((r) => r.bookId === book.id);
      const validScores = bookRatings.filter((r) => r.score !== null);

      return {
        id: book.id,
        title: book.title,
        author: book.author,
        coverUrl: book.coverUrl,
        recommenderName: recommender?.name ?? "Unknown",
        averageScore: book.averageScore,
        ratingsCount: validScores.length,
        completedAt: book.completedAt,
        meetingDate: book.meetingDate,
        status: book.status,
      };
    });

    // Sort: highest avg first, then more ratings, then most recently completed, then alphabetical
    entries.sort((a, b) => {
      const scoreA = a.averageScore ?? -1;
      const scoreB = b.averageScore ?? -1;
      if (scoreB !== scoreA) return scoreB - scoreA;
      if (b.ratingsCount !== a.ratingsCount) return b.ratingsCount - a.ratingsCount;
      const dateA = a.completedAt ? new Date(a.completedAt).getTime() : 0;
      const dateB = b.completedAt ? new Date(b.completedAt).getTime() : 0;
      if (dateB !== dateA) return dateB - dateA;
      return a.title.localeCompare(b.title);
    });

    return entries;
  }

  getBookWormLeaderboard(): BookWormEntry[] {
    const allMembers = this.getMembers();
    const completedBooks = db
      .select()
      .from(books)
      .where(eq(books.status, "completed"))
      .all();

    const entries: BookWormEntry[] = allMembers.map((member) => {
      const recommended = completedBooks.filter(
        (b) => b.recommendedByMemberId === member.id
      );
      const scores = recommended
        .map((b) => b.averageScore)
        .filter((s): s is number => s !== null);

      const avgScore =
        scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null;

      const bestBook = recommended.reduce<{ title: string; score: number } | null>(
        (best, book) => {
          if (book.averageScore === null) return best;
          if (!best || book.averageScore > best.score) {
            return { title: book.title, score: book.averageScore };
          }
          return best;
        },
        null
      );

      return {
        memberId: member.id,
        memberName: member.name,
        averageScore: avgScore,
        completedRecommendations: recommended.length,
        bestBookTitle: bestBook?.title ?? null,
        bestBookScore: bestBook?.score ?? null,
      };
    });

    // Sort: highest avg, then more completed, then highest single, then alphabetical
    entries.sort((a, b) => {
      const scoreA = a.averageScore ?? -1;
      const scoreB = b.averageScore ?? -1;
      if (scoreB !== scoreA) return scoreB - scoreA;
      if (b.completedRecommendations !== a.completedRecommendations)
        return b.completedRecommendations - a.completedRecommendations;
      const bestA = a.bestBookScore ?? -1;
      const bestB = b.bestBookScore ?? -1;
      if (bestB !== bestA) return bestB - bestA;
      return a.memberName.localeCompare(b.memberName);
    });

    return entries;
  }

  // Stats
  getDashboardStats() {
    const allBooks = db.select().from(books).all();
    const completed = allBooks.filter((b) => b.status === "completed");
    const current = allBooks.find((b) => b.status === "current") ?? null;
    const upcoming = allBooks.filter((b) => b.status === "upcoming");

    const avgScores = completed
      .map((b) => b.averageScore)
      .filter((s): s is number => s !== null);

    return {
      totalBooks: allBooks.length,
      completedBooks: completed.length,
      currentBook: current,
      upcomingBooks: upcoming.length,
      averageScore:
        avgScores.length > 0
          ? avgScores.reduce((a, b) => a + b, 0) / avgScores.length
          : null,
    };
  }
}

export const storage = new DatabaseStorage();
