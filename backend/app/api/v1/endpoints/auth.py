from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from urllib.parse import urlencode
import base64
import hashlib
import hmac
import os
import re
import logging
import httpx
import uuid
import jwt
from fastapi import APIRouter, Depends, HTTPException, status, Response
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.db.models import User
from app.api import deps
from app.core import security
from app.core.config import settings
from app.schemas.token import GoogleFinish, Token
from app.schemas.user import UserCreate, User as UserSchema, ForgotPasswordRequest, ResetPasswordRequest

logger = logging.getLogger(__name__)
router = APIRouter()

# Production should always be True; only False for local HTTP dev
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "true").lower() == "true"

@router.post("/logout")
def logout(response: Response):
    samesite_policy = "none" if COOKIE_SECURE else "lax"
    response.delete_cookie(key="access_token", httponly=True, secure=COOKIE_SECURE, samesite=samesite_policy)
    return {"message": "Logged out successfully"}

@router.get("/verify")
def verify_email(token: str, db: Session = Depends(deps.get_db)):
    """Verify a user's email address using a token."""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=400, detail="Invalid verification token")
        
        user = db.query(User).filter(User.id == uuid.UUID(user_id)).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
            
        user.is_verified = True
        db.commit()
        
        # Redirect to frontend with a success message
        return RedirectResponse(f"{settings.FRONTEND_URL}?verified=true")
    except Exception as e:
        return RedirectResponse(f"{settings.FRONTEND_URL}?error=verification_failed")

from app.api.limiter import auth_limiter

@router.post("/login", dependencies=[Depends(auth_limiter)])
def login_access_token(
    db: Session = Depends(deps.get_db), form_data: OAuth2PasswordRequestForm = Depends()
) -> Any:
    """OAuth2 compatible token login, get an access token for future requests."""
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not security.verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    elif not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    elif not user.is_verified:
        raise HTTPException(status_code=403, detail="Email not verified. Please check your inbox.")
    
    access_token = security.create_access_token(
        user.id, 
        extra_claims={"email": user.email}
    )
    
    # Return JSON with token and user info, while also setting the cookie
    return_data = {
        "access_token": access_token,
        "token_type": "bearer",
        "message": "Login successful",
        "user": {
            "id": str(user.id),
            "email": user.email,
            "name": user.name,
            "subscription_tier": user.subscription_tier,
            "is_superuser": user.is_superuser
        }
    }
    
    from fastapi.responses import JSONResponse
    response = JSONResponse(content=return_data)
    samesite_policy = "none" if COOKIE_SECURE else "lax"
    response.set_cookie(
        key="access_token", 
        value=access_token, 
        httponly=True, 
        secure=COOKIE_SECURE, 
        samesite=samesite_policy,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
    return response

@router.post("/register", response_model=UserSchema, dependencies=[Depends(auth_limiter)])
def register_user(
    *,
    db: Session = Depends(deps.get_db),
    user_in: UserCreate,
) -> Any:
    """Register a new user."""
    user = db.query(User).filter(User.email == user_in.email).first()
    if user:
        raise HTTPException(
            status_code=400,
            detail="The user with this email already exists in the system.",
        )
    user = User(
        email=user_in.email,
        password_hash=security.get_password_hash(user_in.password),
        name=user_in.name,
        is_verified=True # Automatically verified for now
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Send verification email if SendGrid is configured
    # from app.services.email import email_service
    # Generate a temporary verification token (reusing the access token logic for simplicity)
    # verify_token = security.create_access_token(user.id, expires_delta=timedelta(hours=24))
    # email_service.send_verification_email(user.email, user.name, verify_token)
    
    return user

from fastapi.responses import RedirectResponse

# The website and this server have different addresses, so browsers that block third-party cookies never send the
# login cookie back. For them the callback also hands the website a short-lived code. It is tied to a secret that
# only the browser that started the login knows, so the code is worth nothing to anyone else.
# Each of these notes has an audience, which is why none of them passes as an access token.
GOOGLE_STATE, GOOGLE_HANDOFF = "google-state", "google-handoff"


def _note(audience: str, minutes: int, **claims) -> str:
    expires = datetime.now(timezone.utc) + timedelta(minutes=minutes)
    return jwt.encode({**claims, "aud": audience, "exp": expires}, settings.SECRET_KEY, algorithm="HS256")


def _read_note(audience: str, note: str) -> dict:
    return jwt.decode(note, settings.SECRET_KEY, algorithms=["HS256"], audience=audience)


def _google_failed() -> RedirectResponse:
    return RedirectResponse(f"{settings.FRONTEND_URL}?error=google_auth_failed")


@router.get("/google/login")
def google_login(challenge: Optional[str] = None):
    """Redirect to Google Login. The challenge is the SHA-256 of a secret the browser keeps."""
    query = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": f"{settings.API_V1_STR_FULL}/auth/callback",
        "response_type": "code",
        "scope": "openid email profile",
    }
    if challenge and re.fullmatch(r"[A-Za-z0-9_-]{43}", challenge):
        query["state"] = _note(GOOGLE_STATE, 15, challenge=challenge)
    return RedirectResponse(f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(query)}")


@router.post("/google/finish", dependencies=[Depends(auth_limiter)])
def google_finish(body: GoogleFinish, db: Session = Depends(deps.get_db)) -> Any:
    """Swap the code from the callback for an access token."""
    try:
        note = _read_note(GOOGLE_HANDOFF, body.code)
        user = db.query(User).filter(User.id == uuid.UUID(note["sub"])).first()
    except (jwt.PyJWTError, KeyError, ValueError):
        raise HTTPException(status_code=400, detail="This login has expired. Please try again.")
    proof = base64.urlsafe_b64encode(hashlib.sha256(body.verifier.encode()).digest()).rstrip(b"=").decode()
    if not user or not hmac.compare_digest(proof, str(note.get("challenge"))):
        raise HTTPException(status_code=400, detail="This login has expired. Please try again.")
    return {
        "access_token": security.create_access_token(user.id, extra_claims={"email": user.email}),
        "token_type": "bearer",
    }

@router.get("/callback")
async def google_callback(
    code: Optional[str] = None,
    state: Optional[str] = None,
    db: Session = Depends(deps.get_db)
) -> Any:
    """Handle Google OAuth2 callback, set cookie, and redirect to frontend."""
    # Without a code, the person pressed Cancel at Google.
    if not code:
        return _google_failed()
    challenge = None
    if state:
        try:
            challenge = _read_note(GOOGLE_STATE, state)["challenge"]
        except (jwt.PyJWTError, KeyError):
            return _google_failed()

    # These should be in your .env file eventually
    client_id = settings.GOOGLE_CLIENT_ID
    client_secret = settings.GOOGLE_CLIENT_SECRET
    # IMPORTANT: This MUST match the redirect_uri sent to Google in the first step
    redirect_uri = f"{settings.API_V1_STR_FULL}/auth/callback"
    
    # 1. Exchange code for Google Access Token
    async with httpx.AsyncClient() as client:
        token_res = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": client_id,
                "client_secret": client_secret,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
            },
        )
        token_data = token_res.json()
        
        if "error" in token_data:
            logger.error(f"Google Token Exchange Error: {token_data.get('error', 'unknown')}")
            return _google_failed()
            
        access_token = token_data.get("access_token")
        
        # 2. Get user info from Google
        user_res = await client.get(
            "https://www.googleapis.com/oauth2/v1/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        google_user = user_res.json()
        email = google_user.get("email")
        name = google_user.get("name", "Google User")

    # 3. Create or login user in our DB
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            email=email,
            name=name,
            password_hash="google_oauth_protected",
            is_verified=True,
            subscription_tier="free"
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # 4. Generate PhishX access token
    phishx_token = security.create_access_token(
        user.id, 
        extra_claims={"email": user.email}
    )
    
    # 5. Redirect to frontend with the cookie set, and with the code for browsers that refuse the cookie.
    # The part after # stays in the browser and is not sent to any server.
    target = settings.FRONTEND_URL
    if challenge:
        target = f"{target.rstrip('/')}/#google={_note(GOOGLE_HANDOFF, 2, sub=str(user.id), challenge=challenge)}"
    response = RedirectResponse(url=target)
    samesite_policy = "none" if COOKIE_SECURE else "lax"
    response.set_cookie(
        key="access_token", 
        value=phishx_token, 
        httponly=True, 
        secure=COOKIE_SECURE, 
        samesite=samesite_policy,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
    return response

@router.post("/forgot-password")
def forgot_password(
    request: ForgotPasswordRequest,
    db: Session = Depends(deps.get_db)
):
    """Initiate a password reset flow."""
    user = db.query(User).filter(User.email == request.email).first()
    if not user:
        # Don't reveal if user exists or not
        return {"message": "If that email is in our system, we sent a password reset link."}
        
    # Send verification email if SendGrid is configured
    from app.services.email import email_service
    # Generate a temporary reset token
    reset_token = security.create_access_token(user.id, expires_delta=timedelta(hours=1))
    email_service.send_password_reset_email(user.email, reset_token)
    
    return {"message": "If that email is in our system, we sent a password reset link."}

@router.post("/reset-password")
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(deps.get_db)
):
    """Complete a password reset flow."""
    try:
        payload = jwt.decode(request.token, settings.SECRET_KEY, algorithms=["HS256"])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=400, detail="Invalid token")
            
        user = db.query(User).filter(User.id == uuid.UUID(user_id)).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
            
        user.password_hash = security.get_password_hash(request.new_password)
        db.commit()
        return {"message": "Password reset successful."}
    except Exception as e:
        logger.error(f"Reset password error: {e}")
        raise HTTPException(status_code=400, detail="Invalid or expired token")
