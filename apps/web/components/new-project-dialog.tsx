// components/new-project-dialog.tsx
"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2, Search, Lock, Globe, GitFork } from "lucide-react";
import { Button } from "@/components/ui/button";
import { projectsApi, githubApi, ApiError } from "@/lib/api-client";
import type { GitHubRepo } from "@/lib/types";

export function NewProjectDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)} className="gap-2">
        <Plus className="h-4 w-4" />
        New Project
      </Button>
      {open && (
        <RepoPicker onClose={() => setOpen(false)} router={router} />
      )}
    </>
  );
}

function RepoPicker({
  onClose,
  router,
}: {
  onClose: () => void;
  router: ReturnType<typeof useRouter>;
}) {
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [connecting, setConnecting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    githubApi
      .listRepos()
      .then((res) => setRepos(res.items))
      .catch(() => setError("Failed to load repositories from GitHub."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () =>
      repos.filter((r) =>
        r.full_name.toLowerCase().includes(search.toLowerCase())
      ),
    [repos, search]
  );

  async function handleSelect(repo: GitHubRepo) {
    setConnecting(repo.full_name);
    setError(null);
    try {
      const project = await projectsApi.create({
        repo_full_name: repo.full_name,
        default_branch: repo.default_branch,
      });
      onClose();
      router.push(`/dashboard/${project.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.body : "Failed to connect repo");
      setConnecting(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-lg bg-card border shadow-xl flex flex-col max-h-[80vh]">
        {/* Header */}
        <div className="p-5 border-b space-y-1">
          <h2 className="text-lg font-semibold">Connect a GitHub Repository</h2>
          <p className="text-sm text-muted-foreground">
            Select a repository to analyze.
          </p>
        </div>

        {/* Search */}
        <div className="px-4 pt-3 pb-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              autoFocus
              className="w-full rounded-md border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="Search repositories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Repo list */}
        <div className="flex-1 overflow-y-auto px-2 pb-2">
          {loading && (
            <div className="flex items-center justify-center py-10 gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">Loading repositories...</span>
            </div>
          )}

          {!loading && error && (
            <p className="text-sm text-destructive text-center py-6">{error}</p>
          )}

          {!loading && !error && filtered.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">
              No repositories found.
            </p>
          )}

          {!loading &&
            !error &&
            filtered.map((repo) => (
              <button
                key={repo.full_name}
                onClick={() => handleSelect(repo)}
                disabled={connecting !== null}
                className="w-full flex items-center gap-3 rounded-md px-3 py-2.5 text-left hover:bg-accent transition-colors disabled:opacity-50"
              >
                {repo.private ? (
                  <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
                ) : (
                  <Globe className="h-4 w-4 text-muted-foreground shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{repo.full_name}</p>
                  {repo.description && (
                    <p className="text-xs text-muted-foreground truncate">
                      {repo.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {repo.language && (
                    <span className="text-xs text-muted-foreground">
                      {repo.language}
                    </span>
                  )}
                  {connecting === repo.full_name && (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  )}
                </div>
              </button>
            ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t flex justify-end">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={connecting !== null}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
