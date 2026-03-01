# app/worker/tasks.py
import logging
import os
import shutil
import tempfile
import uuid
from datetime import datetime, timezone

from celery import shared_task
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import decrypt_token
from app.worker.celery_app import celery_app

logger = logging.getLogger(__name__)


def _get_sync_session():
    """Return a synchronous SQLAlchemy session for use inside Celery tasks."""
    import os
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    database_url = os.environ.get("DATABASE_URL", "")
    # Use the sync psycopg2 driver for Celery (no asyncio event loop available)
    sync_url = database_url.replace("postgresql+asyncpg", "postgresql+psycopg2")
    engine = create_engine(sync_url, pool_pre_ping=True)
    SessionLocal = sessionmaker(bind=engine)
    return SessionLocal()


@celery_app.task(
    bind=True,
    name="analyze_snapshot",
    max_retries=3,
    default_retry_delay=30,
)
def analyze_snapshot(self, snapshot_id: str) -> dict:
    """
    Phase 1 implementation:
    - Fetch the snapshot and its project from the DB
    - Retrieve and decrypt the owner's GitHub token
    - Clone the repo at the specified commit SHA into a temp directory
    - Mark snapshot completed (or failed on error)

    Phase 2 will add AST parsing between clone and cleanup.
    """
    from app.models.project import Project
    from app.models.snapshot import Snapshot, SnapshotStatus
    from app.models.user import User

    db: Session = _get_sync_session()
    clone_dir: str | None = None

    try:
        # ── 1. Load snapshot ────────────────────────────────────────────────
        snapshot = db.execute(
            select(Snapshot).where(Snapshot.id == uuid.UUID(snapshot_id))
        ).scalar_one_or_none()

        if not snapshot:
            logger.error("Snapshot %s not found", snapshot_id)
            return {"error": "snapshot_not_found"}

        # ── 2. Mark running ─────────────────────────────────────────────────
        snapshot.status = SnapshotStatus.running
        snapshot.started_at = datetime.now(timezone.utc)
        db.commit()

        # ── 3. Load project + user token ────────────────────────────────────
        project = db.execute(
            select(Project).where(Project.id == snapshot.project_id)
        ).scalar_one()

        user = db.execute(
            select(User).where(User.id == project.owner_user_id)
        ).scalar_one()

        plain_token = decrypt_token(user.github_token_encrypted)

        # ── 4. Clone repo at commit SHA ──────────────────────────────────────
        import git

        clone_dir = tempfile.mkdtemp(prefix="codedaigram_")
        repo_url = (
            f"https://x-access-token:{plain_token}"
            f"@github.com/{project.repo_full_name}.git"
        )

        logger.info(
            "Cloning %s at %s into %s",
            project.repo_full_name,
            snapshot.commit_sha,
            clone_dir,
        )

        # Clone with no-checkout first, then sparse checkout to the exact SHA
        git_repo = git.Repo.clone_from(
            repo_url,
            clone_dir,
            no_checkout=True,
            env={"GIT_TERMINAL_PROMPT": "0"},
        )
        git_repo.git.checkout(snapshot.commit_sha)

        logger.info(
            "Successfully cloned %s@%s",
            project.repo_full_name,
            snapshot.commit_sha,
        )

        # ── 5. (Phase 2) AST analysis goes here ────────────────────────────

        # ── 6. Mark completed ────────────────────────────────────────────────
        snapshot.status = SnapshotStatus.completed
        snapshot.finished_at = datetime.now(timezone.utc)
        db.commit()

        return {"snapshot_id": snapshot_id, "status": "completed"}

    except Exception as exc:
        logger.exception("analyze_snapshot failed for %s: %s", snapshot_id, exc)

        try:
            from app.models.snapshot import Snapshot, SnapshotStatus

            snapshot = db.execute(
                select(Snapshot).where(Snapshot.id == uuid.UUID(snapshot_id))
            ).scalar_one_or_none()

            if snapshot:
                snapshot.status = SnapshotStatus.failed
                snapshot.finished_at = datetime.now(timezone.utc)
                # Sanitize: don't store tokens in error messages
                error_msg = str(exc)
                if "token" in error_msg.lower() or "password" in error_msg.lower():
                    error_msg = "Clone failed (authentication error)"
                snapshot.error_message = error_msg[:1000]
                db.commit()
        except Exception:
            logger.exception("Failed to update snapshot status to failed")

        raise self.retry(exc=exc)

    finally:
        db.close()
        if clone_dir and os.path.exists(clone_dir):
            shutil.rmtree(clone_dir, ignore_errors=True)
