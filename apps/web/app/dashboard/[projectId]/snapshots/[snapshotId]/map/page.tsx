// app/dashboard/[projectId]/snapshots/[snapshotId]/map/page.tsx
// Phase 3 placeholder — React Flow graph will be implemented here.

import Link from "next/link";
import { ChevronLeft, Map } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  params: { projectId: string; snapshotId: string };
}

export default function MapPage({ params }: Props) {
  return (
    <div className="flex flex-col items-center justify-center h-[70vh] space-y-4 text-center">
      <Map className="h-12 w-12 text-muted-foreground" />
      <div>
        <h1 className="text-xl font-semibold">Dependency Map</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Map view coming in Phase 3. Snapshot ID: {params.snapshotId}
        </p>
      </div>
      <Link href={`/dashboard/${params.projectId}`}>
        <Button variant="outline" className="gap-2">
          <ChevronLeft className="h-4 w-4" />
          Back to project
        </Button>
      </Link>
    </div>
  );
}
