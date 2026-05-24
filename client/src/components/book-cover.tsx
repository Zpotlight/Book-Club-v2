import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

interface BookCoverProps {
  coverUrl: string | null | undefined;
  title: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClasses = {
  sm: "w-12 h-[72px]",
  md: "w-20 h-[120px]",
  lg: "w-32 h-[192px]",
};

export function BookCover({ coverUrl, title, size = "md", className }: BookCoverProps) {
  if (coverUrl) {
    return (
      <div
        className={cn(
          "relative rounded-lg overflow-hidden bg-muted flex-shrink-0 shadow-sm",
          sizeClasses[size],
          className
        )}
      >
        <img
          src={coverUrl}
          alt={`Cover of ${title}`}
          className="w-full h-full object-cover"
          loading="lazy"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.style.display = "none";
            const parent = target.parentElement;
            if (parent) {
              parent.classList.add("flex", "items-center", "justify-center");
              const fallback = document.createElement("div");
              fallback.className = "flex flex-col items-center justify-center text-muted-foreground/40";
              fallback.innerHTML = `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>`;
              parent.appendChild(fallback);
            }
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-lg bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 border border-amber-200/30 dark:border-amber-800/30 flex items-center justify-center flex-shrink-0 shadow-sm",
        sizeClasses[size],
        className
      )}
    >
      <BookOpen className="w-6 h-6 text-amber-400/50" />
    </div>
  );
}
