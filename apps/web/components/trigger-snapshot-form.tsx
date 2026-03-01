// components/trigger-snapshot-form.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { snapshotsApi, ApiError } from "@/lib/api-client";

interface Props {
  projectId: string;
  defaultBranch: string;
}

export function TriggerSnapshotForm({ projectId, defaultBranch }: Props) {
  const router = useRouter();
  const [commitSha, setCommitSha] = useState("");
  const [branch, setBranch] = useState(defaultBranch);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await snapshotsApi.create(projectId, {
        commit_sha: commitSha.trim(),
        branch: branch.trim() || defaultBranch,
        label: `${branch}@${commitSha.slice(0, 8)}`,
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.body : "Failed to create snapshot");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-lg border bg-card p-5 space-y-4">
      <div>
        <h2 className="font-semibold">Run Analysis</h2>
        <p className="text-sm text-muted-foreground">
          Enter a commit SHA to analyze a specific snapshot of the repo.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <input
          className="flex-1 rounded-md border bg-background px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder="Commit SHA (e.g. a1b2c3d4)"
          value={commitSha}
          onChange={(e) => setCommitSha(e.target.value)}
          required
          minLength={7}
        />
        <input
          className="w-32 rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder="Branch"
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
        />
        <Button
          type="submit"
          disabled={loading || !commitSha.trim()}
          className="gap-2"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Zap className="h-4 w-4" />
          )}
          Analyze
        </Button>
      </form>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
