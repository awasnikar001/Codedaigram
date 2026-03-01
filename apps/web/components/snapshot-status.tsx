// components/snapshot-status.tsx
"use client";

import { useEffect, useState } from "react";
import { Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { snapshotsApi } from "@/lib/api-client";
import type { Snapshot, SnapshotStatus } from "@/lib/types";

interface Props {
  snapshotId: string;
  initialStatus: SnapshotStatus;
  onCompleted?: (snapshot: Snapshot) => void;
}

const STATUS_POLL_INTERVAL_MS = 2000;

export function SnapshotStatusBadge({ snapshotId, initialStatus, onCompleted }: Props) {
  const [status, setStatus] = useState<SnapshotStatus>(initialStatus);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (status === "completed" || status === "failed") return;

    const interval = setInterval(async () => {
      try {
        const snapshot = await snapshotsApi.get(snapshotId);
        setStatus(snapshot.status);
        if (snapshot.status === "failed") setErrorMessage(snapshot.error_message);
        if (snapshot.status === "completed") {
          clearInterval(interval);
          onCompleted?.(snapshot);
        }
        if (snapshot.status === "failed") clearInterval(interval);
      } catch {
        // Network error — keep polling
      }
    }, STATUS_POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [snapshotId, status, onCompleted]);

  return (
    <div className="flex items-center gap-2">
      <StatusIcon status={status} />
      <StatusBadge status={status} />
      {errorMessage && (
        <span className="text-xs text-destructive truncate max-w-xs">
          {errorMessage}
        </span>
      )}
    </div>
  );
}

function StatusIcon({ status }: { status: SnapshotStatus }) {
  switch (status) {
    case "queued":
      return <Clock className="h-4 w-4 text-muted-foreground" />;
    case "running":
      return <Loader2 className="h-4 w-4 animate-spin text-primary" />;
    case "completed":
      return <CheckCircle2 className="h-4 w-4 text-green-600" />;
    case "failed":
      return <XCircle className="h-4 w-4 text-destructive" />;
  }
}

function StatusBadge({ status }: { status: SnapshotStatus }) {
  const variantMap = {
    queued: "outline",
    running: "default",
    completed: "success",
    failed: "destructive",
  } as const;

  return (
    <Badge variant={variantMap[status]}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
}
