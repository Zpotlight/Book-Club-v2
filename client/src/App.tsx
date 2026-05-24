import { Switch, Route, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { BookOpen, Loader2, Menu } from "lucide-react";
import { UserProvider, useCurrentUser } from "@/lib/user-context";
import { useState, useEffect } from "react";

import Dashboard from "@/pages/dashboard";
import Queue from "@/pages/queue";
import CurrentRead from "@/pages/current-read";
import Completed from "@/pages/completed";
import BookDetails from "@/pages/book-details";
import BooksLeaderboard from "@/pages/books-leaderboard";
import BookWormLeaderboard from "@/pages/bookworm-leaderboard";
import Members from "@/pages/members";
import NotFound from "@/pages/not-found";
import UserSelect from "@/pages/user-select";
import Restore from "@/pages/restore";

function SidebarBookToggle() {
  const { toggleSidebar } = useSidebar();
  return (
    <button
      onClick={toggleSidebar}
      className="flex items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 hover:bg-primary/10 active:bg-primary/15 transition-colors px-3 py-2 shadow-sm"
      data-testid="button-sidebar-toggle"
      aria-label="Open menu"
    >
      <BookOpen size={28} strokeWidth={1.75} className="text-primary" />
      <Menu size={22} strokeWidth={2.25} className="text-primary/80" />
      <span className="text-xs font-semibold uppercase tracking-wider text-primary/80 hidden sm:inline">Menu</span>
    </button>
  );
}

function AppRouter() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/queue" component={Queue} />
      <Route path="/current" component={CurrentRead} />
      <Route path="/completed" component={Completed} />
      <Route path="/books/:id" component={BookDetails} />
      <Route path="/leaderboard/books" component={BooksLeaderboard} />
      <Route path="/leaderboard/bookworm" component={BookWormLeaderboard} />
      <Route path="/members" component={Members} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthedShell() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };
  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex items-center justify-between px-3 py-1 border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10">
            <SidebarBookToggle />
            <span className="text-xs font-medium text-muted-foreground/50">Book Club</span>
          </header>
          <main className="flex-1 overflow-auto">
            <AppRouter />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function useIsRestoreRoute() {
  const [isRestore, setIsRestore] = useState(
    typeof window !== "undefined" && window.location.hash.startsWith("#/restore")
  );
  useEffect(() => {
    const handler = () => setIsRestore(window.location.hash.startsWith("#/restore"));
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);
  return isRestore;
}

function AppContent() {
  const { currentUserId, isLoaded } = useCurrentUser();
  const isRestoreRoute = useIsRestoreRoute();

  // Restore page bypasses the user-select gate so it can be used on an empty DB.
  if (isRestoreRoute) {
    return <Restore />;
  }

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (currentUserId === null) {
    return <UserSelect />;
  }

  return <AuthedShell />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <UserProvider>
        <TooltipProvider>
          <Router hook={useHashLocation}>
            <AppContent />
          </Router>
          <Toaster />
        </TooltipProvider>
      </UserProvider>
    </QueryClientProvider>
  );
}
