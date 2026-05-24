import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useCurrentUser } from "@/lib/user-context";
import { BookClubLogo } from "@/components/book-club-logo";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import type { Member } from "@shared/schema";

export default function UserSelect() {
  const { setCurrentUserId } = useCurrentUser();
  const [selectedId, setSelectedId] = useState<string>("");

  const { data: members = [], isLoading } = useQuery<Member[]>({
    queryKey: ["/api/members"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/members");
      return res.json();
    },
  });

  const handleContinue = () => {
    if (!selectedId) return;
    setCurrentUserId(parseInt(selectedId, 10));
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12 bg-gradient-to-br from-amber-50 via-background to-orange-50/40">
      <div className="w-full max-w-md flex flex-col items-center">
        {/* Logo + wordmark */}
        <div className="flex flex-col items-center gap-4 mb-12">
          <div className="bg-white rounded-3xl shadow-sm p-4 ring-1 ring-amber-100">
            <BookClubLogo size={88} />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Book Club
            </h1>
            <p className="text-xs text-muted-foreground mt-1 tracking-wide uppercase">
              A shared reading journey
            </p>
          </div>
        </div>

        {/* Selection card */}
        <div className="w-full bg-card rounded-2xl shadow-sm ring-1 ring-border p-6">
          <label className="text-sm font-medium text-foreground block mb-3">
            Who's reading?
          </label>

          {isLoading ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              <Select value={selectedId} onValueChange={setSelectedId}>
                <SelectTrigger
                  className="w-full h-12 text-base"
                  data-testid="select-user"
                >
                  <SelectValue placeholder="Please select user" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((member) => (
                    <SelectItem
                      key={member.id}
                      value={String(member.id)}
                      data-testid={`option-user-${member.id}`}
                    >
                      {member.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                onClick={handleContinue}
                disabled={!selectedId}
                className="w-full mt-4 h-12 text-base"
                data-testid="button-continue"
              >
                Continue
              </Button>
            </>
          )}
        </div>

        <p className="text-xs text-muted-foreground/70 mt-8 text-center">
          Your choice is remembered on this device
        </p>
      </div>
    </div>
  );
}
