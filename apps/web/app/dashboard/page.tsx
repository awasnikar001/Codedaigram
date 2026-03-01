// app/dashboard/page.tsx
import Link from "next/link";
import { GitFork } from "lucide-react";
import { cookies } from "next/headers";
import { NewProjectDialog } from "@/components/new-project-dialog";
import type { Project } from "@/lib/types";

const INTERNAL_API_URL =
  process.env.INTERNAL_API_URL ?? "http://localhost:8000";

async function getProjects(): Promise<Project[]> {
  const cookieStore = cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return [];

  try {
    const res = await fetch(`${INTERNAL_API_URL}/api/projects`, {
      headers: { Cookie: `access_token=${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.items ?? [];
  } catch {
    return [];
  }
}

export default async function DashboardPage() {
  const projects = await getProjects();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="text-muted-foreground">
            Connect a GitHub repository to generate a dependency map.
          </p>
        </div>
        <NewProjectDialog />
      </div>

      {projects.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <Link
      href={`/dashboard/${project.id}`}
      className="block rounded-lg border bg-card p-5 hover:border-primary/50 transition-colors space-y-3"
    >
      <div className="flex items-start gap-3">
        <GitFork className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
        <div className="min-w-0">
          <p className="font-medium truncate">{project.repo_full_name}</p>
          <p className="text-xs text-muted-foreground">
            {project.default_branch} · {project.repo_provider}
          </p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Created {new Date(project.created_at).toLocaleDateString()}
      </p>
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center space-y-4">
      <GitFork className="h-10 w-10 text-muted-foreground" />
      <div>
        <p className="font-medium">No projects yet</p>
        <p className="text-sm text-muted-foreground">
          Connect a GitHub repository to get started.
        </p>
      </div>
      <NewProjectDialog />
    </div>
  );
}
