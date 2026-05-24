import { cn } from "@/lib/utils";
import { STAR_RATINGS, getStarColor, getStarLabel } from "@/lib/constants";

interface StarRatingProps {
  score: number | null;
  maxScore?: number;
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  onSelect?: (score: number | null) => void;
  showLabel?: boolean;
}

/**
 * Colour-graded star rating matching the reference image:
 * 1 = Bad (red), 2 = Poor (orange), 3 = Average (yellow),
 * 4 = Good (lime-green), 5 = Excellent (green).
 *
 * Each star fills from the bottom up to its level colour,
 * with the grey portion remaining above the fill line.
 */
function StarIcon({
  value,
  fillPercent,
  fillColor,
  size,
  isActive,
}: {
  value: number;
  fillPercent: number;
  fillColor: string;
  size: string;
  isActive: boolean;
}) {
  const id = `star-clip-${value}-${Math.random().toString(36).slice(2, 8)}`;

  return (
    <svg viewBox="0 0 24 24" className={cn("transition-transform duration-150", size)}>
      <defs>
        <clipPath id={id}>
          {/* Fill from bottom: y starts at (1 - fillPercent) * 24 */}
          <rect x="0" y={24 - fillPercent * 24} width="24" height={fillPercent * 24} />
        </clipPath>
      </defs>
      {/* Grey background star */}
      <path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z"
        fill="#D1D5DB"
        className="dark:fill-zinc-600"
      />
      {/* Colour-filled portion */}
      {fillPercent > 0 && (
        <path
          d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z"
          fill={fillColor}
          clipPath={`url(#${id})`}
          className={cn(isActive && "star-active")}
        />
      )}
    </svg>
  );
}

/**
 * Returns {fillPercent, fillColor} for a given star position
 * given the current score. All filled stars share the same
 * colour based on the overall rating level:
 * 1 = red, 2 = orange, 3 = yellow, 4 = lime-green, 5 = green.
 */
function getStarAppearance(
  starIndex: number,
  score: number | null
): { fillPercent: number; fillColor: string } {
  const starValue = starIndex + 1;
  if (score === null || score < starValue) {
    return { fillPercent: 0, fillColor: "#D1D5DB" };
  }
  // All filled stars use the colour of the score level
  return { fillPercent: 1, fillColor: getStarColor(score) };
}

export function StarRating({
  score,
  maxScore = 5,
  size = "md",
  interactive = false,
  onSelect,
  showLabel = false,
}: StarRatingProps) {
  const sizes = {
    sm: "w-5 h-5",
    md: "w-6 h-6 sm:w-7 sm:h-7",
    lg: "w-9 h-9",
  };

  const handleClick = (value: number) => {
    if (!interactive || !onSelect) return;
    // Click same score again to clear
    if (value === score) {
      onSelect(null);
    } else {
      onSelect(value);
    }
  };

  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: maxScore }, (_, i) => {
        const value = i + 1;
        const { fillPercent, fillColor } = getStarAppearance(i, score);

        return (
          <button
            key={value}
            type="button"
            disabled={!interactive}
            onClick={() => handleClick(value)}
            className={cn(
              "relative transition-all duration-150",
              interactive && "cursor-pointer hover:scale-110 active:scale-95",
              !interactive && "cursor-default"
            )}
            data-testid={`star-${value}`}
            aria-label={`${value} star${value !== 1 ? "s" : ""} — ${getStarLabel(value)}`}
          >
            <StarIcon
              value={value}
              fillPercent={fillPercent}
              fillColor={fillColor}
              size={sizes[size]}
              isActive={score !== null && value <= score}
            />
          </button>
        );
      })}
      {showLabel && score !== null && (
        <span className="ml-2 text-sm font-medium text-muted-foreground hidden sm:inline">
          {getStarLabel(score)}
        </span>
      )}
      {showLabel && score === null && (
        <span className="ml-2 text-sm font-medium text-muted-foreground/60 hidden sm:inline">
          No score
        </span>
      )}
    </div>
  );
}

interface AverageScoreDisplayProps {
  score: number | null | undefined;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

export function AverageScoreDisplay({ score, size = "md", showLabel = true }: AverageScoreDisplayProps) {
  const textSizes = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-3xl",
  };

  if (score === null || score === undefined) {
    return (
      <div className="flex items-center gap-2">
        <span className={cn("font-bold text-muted-foreground/40", textSizes[size])}>—</span>
        {showLabel && (
          <span className="text-xs font-medium text-muted-foreground/50 uppercase tracking-wider">
            No ratings yet
          </span>
        )}
      </div>
    );
  }

  // Choose colour based on rounded score
  const rounded = Math.round(score);
  const color = getStarColor(Math.max(1, Math.min(5, rounded)));

  return (
    <div className="flex items-center gap-2.5">
      <div className="flex items-center gap-1.5">
        <svg viewBox="0 0 24 24" className="w-5 h-5">
          <path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z"
            fill={color}
          />
        </svg>
        <span className={cn("font-bold tabular-nums", textSizes[size])} style={{ color }}>
          {score.toFixed(1)}
        </span>
      </div>
      {showLabel && (
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Average
        </span>
      )}
    </div>
  );
}
