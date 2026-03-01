// lib/types.ts — shared API response types

export type SnapshotStatus = "queued" | "running" | "completed" | "failed";

export interface User {
  id: string;
  login: string;
  email: string | null;
}

export interface Project {
  id: string;
  owner_user_id: string;
  repo_provider: string;
  repo_full_name: string;
  default_branch: string;
  created_at: string;
}

export interface Snapshot {
  id: string;
  project_id: string;
  commit_sha: string;
  branch: string | null;
  label: string | null;
  status: SnapshotStatus;
  started_at: string | null;
  finished_at: string | null;
  error_message: string | null;
  created_at: string;
}

export interface ProjectListResponse {
  items: Project[];
}

export interface SnapshotListResponse {
  items: Snapshot[];
}
