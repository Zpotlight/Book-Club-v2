import { useState } from "react";
import { Button } from "@/components/ui/button";
import { BookClubLogo } from "@/components/book-club-logo";
import { Loader2, Upload, CheckCircle2, AlertCircle } from "lucide-react";

export default function Restore() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [message, setMessage] = useState<string>("");
  const [result, setResult] = useState<{ books: number; ratings: number } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    setStatus("idle");
    setMessage("");
  };

  const handleRestore = async () => {
    if (!file) return;
    setStatus("uploading");
    setMessage("");

    try {
      const text = await file.text();
      let payload: any;
      try {
        payload = JSON.parse(text);
      } catch {
        setStatus("error");
        setMessage("That file isn't valid JSON. Please pick the backup file you downloaded from /api/backup.");
        return;
      }

      // Inline API_BASE handling — same as queryClient — so we can read error bodies without throwing.
      const API_BASE = "__PORT_5000__".startsWith("__") ? "" : "__PORT_5000__";
      const res = await fetch(`${API_BASE}/api/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || `Restore failed (HTTP ${res.status})`);
        return;
      }

      setStatus("success");
      setResult(data.restored);
    } catch (err: any) {
      setStatus("error");
      setMessage(err?.message || "Something went wrong during restore");
    }
  };

  const handleDownloadBackup = () => {
    const API_BASE = "__PORT_5000__".startsWith("__") ? "" : "__PORT_5000__";
    window.location.href = `${API_BASE}/api/backup`;
  };

  return (
    <div className="min-h-screen flex items-start sm:items-center justify-center px-6 py-12 bg-gradient-to-br from-amber-50 via-background to-orange-50/40">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3 mb-8">
          <div className="bg-white rounded-2xl shadow-sm p-3 ring-1 ring-amber-100">
            <BookClubLogo size={56} />
          </div>
          <div className="text-center">
            <h1 className="text-lg font-bold tracking-tight">Book Club</h1>
            <p className="text-xs text-muted-foreground tracking-wide uppercase mt-0.5">
              Backup & Restore
            </p>
          </div>
        </div>

        {/* Download card */}
        <div className="bg-card rounded-2xl shadow-sm ring-1 ring-border p-6 mb-4">
          <h2 className="text-sm font-semibold mb-1">Download a backup</h2>
          <p className="text-xs text-muted-foreground mb-4">
            Saves a JSON file with everything — books, ratings, meeting dates, members.
          </p>
          <Button
            onClick={handleDownloadBackup}
            variant="outline"
            className="w-full h-11"
            data-testid="button-download-backup"
          >
            Download backup file
          </Button>
        </div>

        {/* Restore card */}
        <div className="bg-card rounded-2xl shadow-sm ring-1 ring-border p-6">
          <h2 className="text-sm font-semibold mb-1">Restore from backup</h2>
          <p className="text-xs text-muted-foreground mb-4">
            Only works when the app's database is empty. Use this after switching to a Railway volume.
          </p>

          <label
            htmlFor="backup-file"
            className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-border rounded-xl px-4 py-8 cursor-pointer hover:border-primary/50 hover:bg-accent/30 transition-colors"
          >
            <Upload className="size-6 text-muted-foreground" />
            <span className="text-sm font-medium">
              {file ? file.name : "Choose backup file"}
            </span>
            <span className="text-xs text-muted-foreground">
              {file ? `${(file.size / 1024).toFixed(1)} KB` : "JSON file from /api/backup"}
            </span>
            <input
              id="backup-file"
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
              data-testid="input-backup-file"
            />
          </label>

          <Button
            onClick={handleRestore}
            disabled={!file || status === "uploading"}
            className="w-full mt-4 h-11"
            data-testid="button-restore"
          >
            {status === "uploading" ? (
              <>
                <Loader2 className="size-4 animate-spin mr-2" />
                Restoring...
              </>
            ) : (
              "Restore now"
            )}
          </Button>

          {status === "success" && result && (
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-emerald-800 text-sm">
              <CheckCircle2 className="size-4 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Restore complete</p>
                <p className="text-xs mt-0.5">
                  Restored {result.books} book{result.books !== 1 ? "s" : ""} and {result.ratings}{" "}
                  rating{result.ratings !== 1 ? "s" : ""}. Your data is back.
                </p>
              </div>
            </div>
          )}

          {status === "error" && (
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-red-800 text-sm">
              <AlertCircle className="size-4 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Couldn't restore</p>
                <p className="text-xs mt-0.5">{message}</p>
              </div>
            </div>
          )}
        </div>

        <p className="text-[11px] text-muted-foreground/70 mt-6 text-center">
          This page is for admin use. Bookmark it as a hidden URL.
        </p>
      </div>
    </div>
  );
}
