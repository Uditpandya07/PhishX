from typing import Any, Literal, Optional
from fastapi import APIRouter, Depends, Header, Request
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.api import deps
from app.core.config import settings
from app.db.models import User
from app.services import billing

router = APIRouter()

class SubscriptionCreate(BaseModel):
    plan_id: Literal["pro", "enterprise"]

@router.post("/create-subscription")
def create_subscription(
    sub_in: SubscriptionCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Create a Razorpay subscription for an upgrade."""
    subscription = billing.begin(db, current_user, sub_in.plan_id)
    return {
        "subscription_id": subscription["id"],
        "amount": billing.PLANS[sub_in.plan_id]["amount"],
        "currency": billing.CURRENCY,
        "key_id": settings.RAZORPAY_KEY_ID.strip(),
    }

class PaymentVerification(BaseModel):
    razorpay_payment_id: str
    razorpay_subscription_id: str
    razorpay_signature: str
    # Still sent by the website, but the plan is read from the subscription that was paid for.
    plan_id: Optional[str] = None

@router.post("/verify-payment")
def verify_payment(
    payment_data: PaymentVerification,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Verify a Razorpay subscription payment and upgrade the user."""
    tier = billing.confirm(
        db, current_user, payment_data.razorpay_subscription_id, payment_data.razorpay_payment_id, payment_data.razorpay_signature
    )
    return {"status": "success", "tier": tier}

@router.get("/subscription")
def get_subscription_details(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Get active subscription details live from Razorpay."""
    return billing.details(db, current_user)

@router.post("/cancel-subscription")
def cancel_subscription(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Cancel Razorpay subscription."""
    billing.cancel(db, current_user)
    return {"status": "success", "message": "Subscription cancelled successfully"}

async def _raw_body(request: Request) -> bytes:
    # The signature covers the exact bytes, so they must not be parsed first.
    return await request.body()

@router.post("/webhook")
def razorpay_webhook(
    body: bytes = Depends(_raw_body),
    x_razorpay_signature: Optional[str] = Header(None),
    db: Session = Depends(deps.get_db),
) -> Any:
    """Razorpay reports renewals, failed charges and cancellations here."""
    return {"status": billing.webhook(db, body, x_razorpay_signature)}
