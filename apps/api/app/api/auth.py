# app/api/auth.py
import httpx
from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.deps import get_current_user
from app.core.security import create_access_token, decrypt_token, encrypt_token
from app.db import get_db
from app.models.user import User

router = APIRouter()
settings = get_settings()

GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize"
GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token"
GITHUB_USER_URL = "https://api.github.com/user"


@router.get("/login")
async def github_login():
    """Redirect the browser to GitHub OAuth authorization page."""
    params = (
        f"client_id={settings.github_client_id}"
        f"&scope=read:user,repo"
        f"&redirect_uri={settings.api_base_url}/api/auth/callback"
    )
    return RedirectResponse(url=f"{GITHUB_AUTHORIZE_URL}?{params}")


@router.get("/callback")
async def github_callback(
    code: str,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    """
    GitHub redirects here with ?code=...
    Exchange code for access_token, upsert user, set JWT cookie.
    """
    async with httpx.AsyncClient() as client:
        token_resp = await client.post(
            GITHUB_TOKEN_URL,
            headers={"Accept": "application/json"},
            data={
                "client_id": settings.github_client_id,
                "client_secret": settings.github_client_secret,
                "code": code,
                "redirect_uri": f"{settings.api_base_url}/api/auth/callback",
            },
        )
    token_data = token_resp.json()

    access_token = token_data.get("access_token")
    if not access_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="GitHub OAuth failed: no access_token returned",
        )

    async with httpx.AsyncClient() as client:
        user_resp = await client.get(
            GITHUB_USER_URL,
            headers={"Authorization": f"Bearer {access_token}"},
        )
    if user_resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to fetch GitHub user info",
        )
    gh_user = user_resp.json()

    github_id = str(gh_user["id"])
    login = gh_user.get("login", "")
    email = gh_user.get("email")
    encrypted_token = encrypt_token(access_token)

    result = await db.execute(select(User).where(User.github_id == github_id))
    user = result.scalar_one_or_none()

    if user:
        user.github_token_encrypted = encrypted_token
        user.login = login
        user.email = email
    else:
        user = User(
            github_id=github_id,
            login=login,
            email=email,
            github_token_encrypted=encrypted_token,
        )
        db.add(user)

    await db.commit()
    await db.refresh(user)

    jwt_token = create_access_token(str(user.id))

    redirect = RedirectResponse(
        url=f"{settings.frontend_url}/dashboard",
        status_code=status.HTTP_302_FOUND,
    )
    redirect.set_cookie(
        key="access_token",
        value=jwt_token,
        httponly=True,
        samesite="lax",
        secure=False,  # set True in production (HTTPS)
        max_age=settings.jwt_expire_minutes * 60,
        path="/",
    )
    return redirect


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie(key="access_token", path="/")
    return {"message": "Logged out"}


@router.get("/me")
async def me(current_user: User = Depends(get_current_user)):
    return {
        "id": str(current_user.id),
        "login": current_user.login,
        "email": current_user.email,
    }
