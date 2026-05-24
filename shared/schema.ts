import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const members = sqliteTable("members", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  displayOrder: integer("display_order").notNull().default(0),
});

export const books = sqliteTable("books", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  openLibraryKey: text("open_library_key"),
  title: text("title").notNull(),
  author: text("author"),
  synopsis: text("synopsis"),
  genresOrSubjects: text("genres_or_subjects"), // JSON string array
  coverUrl: text("cover_url"),
  recommendedByMemberId: integer("recommended_by_member_id").notNull().references(() => members.id),
  status: text("status", { enum: ["upcoming", "current", "completed"] }).notNull().default("upcoming"),
  averageScore: real("average_score"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
  completedAt: text("completed_at"),
  meetingDate: text("meeting_date"), // optional date when the book was discussed/rated
});

export const ratings = sqliteTable("ratings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  bookId: integer("book_id").notNull().references(() => books.id),
  memberId: integer("member_id").notNull().references(() => members.id),
  score: integer("score"), // null means "no score given", 1-5 otherwise
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// Insert schemas
export const insertMemberSchema = createInsertSchema(members).omit({ id: true });
export const insertBookSchema = createInsertSchema(books).omit({
  id: true,
  averageScore: true,
  createdAt: true,
  updatedAt: true,
  completedAt: true,
}).extend({
  title: z.string().min(1, "Title is required"),
  recommendedByMemberId: z.number().int().positive("Recommender is required"),
  status: z.enum(["upcoming", "current", "completed"]).default("upcoming"),
});
export const insertRatingSchema = createInsertSchema(ratings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  score: z.number().int().min(1).max(5).nullable(),
});

// Types
export type Member = typeof members.$inferSelect;
export type InsertMember = z.infer<typeof insertMemberSchema>;
export type Book = typeof books.$inferSelect;
export type InsertBook = z.infer<typeof insertBookSchema>;
export type Rating = typeof ratings.$inferSelect;
export type InsertRating = z.infer<typeof insertRatingSchema>;

// Book with related data
export type BookWithDetails = Book & {
  recommender: Member;
  ratings: (Rating & { member: Member })[];
};

// Member stats
export type MemberWithStats = Member & {
  booksRecommended: number;
  completedRecommendations: number;
  averageRecommendationScore: number | null;
};

// Leaderboard types
export type BookLeaderboardEntry = {
  id: number;
  title: string;
  author: string | null;
  coverUrl: string | null;
  recommenderName: string;
  averageScore: number | null;
  ratingsCount: number;
  completedAt: string | null;
  meetingDate: string | null;
  status: string;
};

export type BookWormEntry = {
  memberId: number;
  memberName: string;
  averageScore: number | null;
  completedRecommendations: number;
  bestBookTitle: string | null;
  bestBookScore: number | null;
};
