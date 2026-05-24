export const MEMBER_NAMES = [
  "Rachel",
  "Catherine",
  "Vicky",
  "Sarah",
  "Jane L",
  "Jane M",
  "Elaine",
  "Kirsty",
] as const;

export const STATUS_LABELS: Record<string, string> = {
  upcoming: "Upcoming",
  current: "Current Read",
  completed: "Completed",
};

export const STAR_RATINGS = [
  { value: 1, label: "Bad", color: "#DC2626" },
  { value: 2, label: "Poor", color: "#F97316" },
  { value: 3, label: "Average", color: "#EAB308" },
  { value: 4, label: "Good", color: "#A3E635" },
  { value: 5, label: "Excellent", color: "#16A34A" },
] as const;

export function formatScore(score: number | null | undefined): string {
  if (score === null || score === undefined) return "—";
  return score.toFixed(1);
}

export function getStarColor(value: number): string {
  const rating = STAR_RATINGS.find((r) => r.value === value);
  return rating?.color ?? "#D1D5DB";
}

export function getStarLabel(value: number): string {
  const rating = STAR_RATINGS.find((r) => r.value === value);
  return rating?.label ?? "";
}

export function getOpenLibraryCoverUrl(coverId: number | null, size: "S" | "M" | "L" = "M"): string | null {
  if (!coverId) return null;
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}
