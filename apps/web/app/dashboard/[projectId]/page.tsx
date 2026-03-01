// app/dashboard/[projectId]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { GitCommit, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TriggerSnapshotForm } from "@/components/trigger-snapshot-form";
import { SnapshotStatusBadge } from "@/components/snapshot-status";
import type { Project, Snapshot } from "@/lib/types";

const INTERNAL_API_URL =
  process.env.INTERNAL_API_URL ?? "http://localhost:8000";

function getAuthHeader() {
  const cookieStore = cookies();
  const token = cookieStore.get("access_token")?.value;
  return token ? { Cookie: `access_token=${token}` } : {};
}

interface Props {
  params: { projectId: string };
}

export default async function ProjectPage({ params }: Props) {
  const authHeader = getAuthHeader();

  let project: Project;
  try {
    const res = await fetch(
      `${INTERNAL_API_URL}/api/projects/${params.projectId}`,
      { headers: authHeader, cache: "no-store" }
    );
    if (!res.ok) notFound();
    project = await res.json();
  } catch {
    notFound();
  }

  let snapshots: Snapshot[] = [];
  try {
    const res = await fetch(
      `${INTERNAL_API_URL}/api/projects/${params.projectId}/snapshots`,
      { headers: authHeader, cache: "no-store" }
    );
    if (res.ok) {
      const data = await res.json();
      snapshots = data.items ?? [];
    }
  } catch {
    // non-critical
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon">
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {project.repo_full_name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {project.default_branch} · {project.repo_provider}
          </p>
        </div>
      </div>

      <TriggerSnapshotForm
        projectId={params.projectId}
        defaultBranch={project.default_branch}
      />

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Snapshots</h2>
        {snapshots.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No snapshots yet. Trigger one above.
          </p>
        ) : (
          <div className="divide-y rounded-lg border">
            {snapshots.map((snapshot) => (
              <SnapshotRow key={snapshot.id} snapshot={snapshot} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SnapshotRow({ snapshot }: { snapshot: Snapshot }) {
  const isClickable = snapshot.status === "completed";
  const content = (
    <div className="flex items-center justify-between p-4">
      <div className="flex items-center gap-3 min-w-0">
        <GitCommit className="h-4 w-4 text-muted-foreground shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-mono truncate">
            {snapshot.commit_sha.slice(0, 12)}
          </p>
          {snapshot.label && (
            <p className="text-xs text-muted-foreground">{snapshot.label}</p>
          )}
        </div>
      </div>
      <SnapshotStatusBadge
        snapshotId={snapshot.id}
        initialStatus={snapshot.status}
      />
    </div>
  );

  if (isClickable) {
    return (
      <Link
        href={`/dashboard/${snapshot.project_id}/snapshots/${snapshot.id}/map`}
        className="block hover:bg-muted/50 transition-colors"
      >
        {content}
      </Link>
    );
  }
  return <div>{content}</div>;
}
