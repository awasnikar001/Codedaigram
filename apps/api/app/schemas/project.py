# app/schemas/project.py
import uuid
from datetime import datetime

from pydantic import BaseModel


class ProjectCreate(BaseModel):
    repo_full_name: str
    default_branch: str = "main"
    repo_provider: str = "github"


class ProjectResponse(BaseModel):
    id: uuid.UUID
    owner_user_id: uuid.UUID
    repo_provider: str
    repo_full_name: str
    default_branch: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ProjectListResponse(BaseModel):
    items: list[ProjectResponse]
