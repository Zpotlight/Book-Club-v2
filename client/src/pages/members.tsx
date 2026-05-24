import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { AverageScoreDisplay } from "@/components/star-rating";
import { Skeleton } from "@/components/ui/skeleton";
import { Users } from "lucide-react";
import type { MemberWithStats } from "@shared/schema";

export default function Members() {
  const { data: members = [], isLoading } = useQuery<MemberWithStats[]>({
    queryKey: ["/api/members/stats"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-32" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto" data-testid="members-page">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Members</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {members.length} members in the club
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {members.map((member) => (
          <Card key={member.id} className="border-card-border">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/40 dark:to-orange-900/40 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-amber-700 dark:text-amber-300">
                      {member.name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">{member.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {member.booksRecommended} pick{member.booksRecommended !== 1 ? "s" : ""} ·{" "}
                      {member.completedRecommendations} completed
                    </p>
                  </div>
                </div>
              </div>
              {member.averageRecommendationScore !== null && (
                <div className="mt-3 pt-3 border-t border-border">
                  <AverageScoreDisplay
                    score={member.averageRecommendationScore}
                    size="sm"
                    showLabel
                  />
                </div>
              )}
              {member.averageRecommendationScore === null && member.completedRecommendations === 0 && (
                <div className="mt-3 pt-3 border-t border-border">
                  <p className="text-xs text-muted-foreground/60">No completed picks yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
