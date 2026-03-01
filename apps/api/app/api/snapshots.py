# app/api/snapshots.py
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.db import get_db
from app.models.project import Project
from app.models.snapshot import Snapshot, SnapshotStatus
from app.models.user import User
from app.schemas.snapshot import SnapshotCreate, SnapshotListResponse, SnapshotResponse

router = APIRouter()


@router.post(
    "/projects/{project_id}/snapshots",
    response_model=SnapshotResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_snapshot(
    project_id: uuid.UUID,
    body: SnapshotCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project).where(
            Project.id == project_id,
            Project.owner_user_id == current_user.id,
        )
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    snapshot = Snapshot(
        project_id=project_id,
        commit_sha=body.commit_sha,
        branch=body.branch,
        label=body.label,
        status=SnapshotStatus.queued,
    )
    db.add(snapshot)
    await db.commit()
    await db.refresh(snapshot)

    # Enqueue analysis job
    from app.worker.tasks import analyze_snapshot
    analyze_snapshot.delay(str(snapshot.id))

    return snapshot


@router.get(
    "/projects/{project_id}/snapshots",
    response_model=SnapshotListResponse,
)
async def list_snapshots(
    project_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project).where(
            Project.id == project_id,
            Project.owner_user_id == current_user.id,
        )
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    result = await db.execute(
        select(Snapshot)
        .where(Snapshot.project_id == project_id)
        .order_by(Snapshot.created_at.desc())
    )
    snapshots = result.scalars().all()
    return SnapshotListResponse(items=list(snapshots))


@router.get("/snapshots/{snapshot_id}", response_model=SnapshotResponse)
async def get_snapshot(
    snapshot_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Snapshot)
        .join(Project, Snapshot.project_id == Project.id)
        .where(
            Snapshot.id == snapshot_id,
            Project.owner_user_id == current_user.id,
        )
    )
    snapshot = result.scalar_one_or_none()
    if not snapshot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Snapshot not found")
    return snapshot
