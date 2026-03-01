# app/api/github.py
import httpx
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.deps import get_current_user
from app.core.security import decrypt_token
from app.models.user import User

router = APIRouter()

GITHUB_REPOS_URL = "https://api.github.com/user/repos"


@router.get("/repos")
async def list_github_repos(
    current_user: User = Depends(get_current_user),
    page: int = 1,
    per_page: int = 100,
):
    """
    Fetch the authenticated user's GitHub repositories using their stored token.
    Returns repos sorted by last pushed, including both owned and member repos.
    """
    token = decrypt_token(current_user.github_token_encrypted)

    params = {
        "sort": "pushed",
        "direction": "desc",
        "per_page": per_page,
        "page": page,
        "affiliation": "owner,collaborator,organization_member",
    }

    async with httpx.AsyncClient() as client:
        resp = await client.get(
            GITHUB_REPOS_URL,
            headers={
                "Authorization": f"Bearer {token}",
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
            },
            params=params,
        )

    if resp.status_code == 401:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="GitHub token expired or revoked. Please sign in again.",
        )
    if not resp.is_success:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to fetch repositories from GitHub.",
        )

    repos = resp.json()

    return {
        "items": [
            {
                "full_name": r["full_name"],
                "name": r["name"],
                "owner": r["owner"]["login"],
                "private": r["private"],
                "description": r.get("description"),
                "default_branch": r.get("default_branch", "main"),
                "language": r.get("language"),
                "pushed_at": r.get("pushed_at"),
            }
            for r in repos
        ]
    }
