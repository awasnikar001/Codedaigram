# app/worker/celery_app.py
from celery import Celery

from app.config import get_settings

settings = get_settings()

celery_app = Celery(
    "codedaigram",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
    include=["app.worker.tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    # Retry transient failures (e.g. network blips cloning a repo)
    task_acks_late=True,
    task_reject_on_worker_lost=True,
)
