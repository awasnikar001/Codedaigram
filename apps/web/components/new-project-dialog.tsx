// components/new-project-dialog.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { projectsApi, ApiError } from "@/lib/api-client";

export function NewProjectDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [repoFullName, setRepoFullName] = useState("");
  const [defaultBranch, setDefaultBranch] = useState("main");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const project = await projectsApi.create({
        repo_full_name: repoFullName.trim(),
        default_branch: defaultBranch.trim() || "main",
      });
      setOpen(false);
      setRepoFullName("");
      router.push(`/dashboard/${project.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.body : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} className="gap-2">
        <Plus className="h-4 w-4" />
        New Project
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg bg-card border p-6 space-y-5 shadow-xl">
        <div>
          <h2 className="text-lg font-semibold">Connect a GitHub Repo</h2>
          <p className="text-sm text-muted-foreground">
            Enter the full repository name to connect.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-medium" htmlFor="repo">
              Repository
            </label>
            <input
              id="repo"
              className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="owner/repo-name"
              value={repoFullName}
              onChange={(e) => setRepoFullName(e.target.value)}
              required
              pattern="[^/]+/[^/]+"
              title="Format: owner/repo-name"
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium" htmlFor="branch">
              Default branch
            </label>
            <input
              id="branch"
              className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="main"
              value={defaultBranch}
              onChange={(e) => setDefaultBranch(e.target.value)}
            />
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <div className="flex gap-3 justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !repoFullName.trim()}>
              {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Connect
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
