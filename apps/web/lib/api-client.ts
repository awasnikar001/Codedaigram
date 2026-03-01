// lib/api-client.ts
// All requests go through Next.js rewrites → FastAPI.
// Cookies are sent automatically (same origin after rewrite).

import type {
  GitHubRepoListResponse,
  Project,
  ProjectListResponse,
  Snapshot,
  SnapshotListResponse,
  User,
} from "@/lib/types";

const BASE = "/api";

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const body = await res.text();
    throw new ApiError(res.status, body);
  }

  return res.json() as Promise<T>;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: string
  ) {
    super(`API error ${status}: ${body}`);
  }
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export const authApi = {
  me: () => request<User>("/auth/me"),
  logout: () => request<{ message: string }>("/auth/logout", { method: "POST" }),
};

// ─── Projects ────────────────────────────────────────────────────────────────

export const projectsApi = {
  list: () => request<ProjectListResponse>("/projects"),

  get: (projectId: string) =>
    request<Project>(`/projects/${projectId}`),

  create: (body: {
    repo_full_name: string;
    default_branch?: string;
    repo_provider?: string;
  }) =>
    request<Project>("/projects", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  delete: (projectId: string) =>
    request<void>(`/projects/${projectId}`, { method: "DELETE" }),
};

// ─── GitHub ──────────────────────────────────────────────────────────────────

export const githubApi = {
  listRepos: () => request<GitHubRepoListResponse>("/github/repos"),
};

// ─── Snapshots ───────────────────────────────────────────────────────────────

export const snapshotsApi = {
  list: (projectId: string) =>
    request<SnapshotListResponse>(`/projects/${projectId}/snapshots`),

  get: (snapshotId: string) =>
    request<Snapshot>(`/snapshots/${snapshotId}`),

  create: (
    projectId: string,
    body: { commit_sha: string; branch?: string; label?: string }
  ) =>
    request<Snapshot>(`/projects/${projectId}/snapshots`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
};
