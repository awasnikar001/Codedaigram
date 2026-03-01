# app/schemas/snapshot.py
import uuid
from datetime import datetime

from pydantic import BaseModel

from app.models.snapshot import SnapshotStatus


class SnapshotCreate(BaseModel):
    commit_sha: str
    branch: str | None = None
    label: str | None = None


class SnapshotResponse(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    commit_sha: str
    branch: str | None
    label: str | None
    status: SnapshotStatus
    started_at: datetime | None
    finished_at: datetime | None
    error_message: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class SnapshotListResponse(BaseModel):
    items: list[SnapshotResponse]
