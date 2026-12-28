"""Razorpay subscriptions. This is the only place that decides who has which paid plan.

Razorpay's own answer always counts, never what the browser says. The plan and the owner
are written into the notes of a subscription when it is created here, and read back from there.
"""
import hashlib
import hmac
import json
import logging
import re
import time
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

import razorpay
import requests
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import Payment, User

logger = logging.getLogger(__name__)

# Amounts are in paise, the way Razorpay counts.
PLANS: Dict[str, Dict[str, Any]] = {
    "pro": {"name": "PhishX Pro", "amount": 99900},
    "enterprise": {"name": "PhishX Enterprise", "amount": 499900},
}
CURRENCY = "INR"
RANK = {"free": 0, "pro": 1, "enterprise": 2}
INDIA = timezone(timedelta(hours=5, minutes=30))

# "pending" means that a renewal failed and Razorpay is still trying. Access stays until it gives up.
PAID = {"authenticated", "active", "pending"}
ENDED = {"cancelled", "completed", "expired"}
UNPAID = ENDED | {"halted", "paused"}

CHECK_EVERY = 6 * 3600
CHECK_CHECKOUT_EVERY = 60

RAZORPAY_ERRORS = (
    razorpay.errors.BadRequestError,
    razorpay.errors.GatewayError,
    razorpay.errors.ServerError,
    requests.RequestException,
    ValueError,
)


# ---------- connection ----------

class _Session(requests.Session):
    """Razorpay's client waits for ever by default, which would block a page of ours."""

    def request(self, *args, **kwargs):
        kwargs.setdefault("timeout", (4, 8))
        return super().request(*args, **kwargs)


def configured() -> bool:
    """True when real keys are set. The placeholders of .env.example do not count."""
    key, secret = (settings.RAZORPAY_KEY_ID or "").strip(), (settings.RAZORPAY_KEY_SECRET or "").strip()
    return bool(re.fullmatch(r"rzp_(test|live)_[A-Za-z0-9]+", key) and re.fullmatch(r"[A-Za-z0-9]{16,}", secret))


def client() -> razorpay.Client:
    if not configured():
        raise HTTPException(status_code=503, detail="Paid plans are not open yet. Please check back soon.")
    return razorpay.Client(session=_Session(), auth=(settings.RAZORPAY_KEY_ID.strip(), settings.RAZORPAY_KEY_SECRET.strip()))


_plan_ids: Dict[Any, str] = {}


def plan_id(rzp, tier: str) -> str:
    """The Razorpay plan of a tier: from the settings, else the one made earlier, else a new one."""
    fixed = settings.RAZORPAY_PRO_PLAN_ID if tier == "pro" else settings.RAZORPAY_ENTERPRISE_PLAN_ID
    if fixed and fixed.strip():
        return fixed.strip()
    key, want = (settings.RAZORPAY_KEY_ID, tier), PLANS[tier]
    if key not in _plan_ids:
        def same(plan) -> bool:
            item = plan.get("item") or {}
            return (plan.get("period"), plan.get("interval"), item.get("name"), item.get("amount"), item.get("currency")) == ("monthly", 1, want["name"], want["amount"], CURRENCY)

        found = next((p["id"] for p in rzp.plan.all({"count": 100}).get("items", []) if same(p)), None)
        _plan_ids[key] = found or rzp.plan.create({
            "period": "monthly",
            "interval": 1,
            "item": {"name": want["name"], "amount": want["amount"], "currency": CURRENCY, "description": f"{want['name']}, monthly"},
        })["id"]
    return _plan_ids[key]


# ---------- what we remember about an account ----------

def _note(user: User) -> Dict[str, Any]:
    return dict((user.metadata_json or {}).get("billing") or {})


def _keep(user: User, **values) -> None:
    # A new dictionary each time, otherwise the database does not notice the change.
    user.metadata_json = {**(user.metadata_json or {}), "billing": {**_note(user), **values}}


def tier_of(user: User) -> str:
    tier = (user.subscription_tier or "free").lower()
    return tier if tier in RANK else "free"


def running(user: User) -> bool:
    """There is a subscription at Razorpay that may still charge this person."""
    return bool(user.razorpay_subscription_id) and user.subscription_status not in ENDED


def stop(rzp, subscription_id: str) -> bool:
    """End a subscription at Razorpay. True once it cannot charge any more."""
    try:
        rzp.subscription.cancel(subscription_id)
        return True
    except RAZORPAY_ERRORS as e:
        if "does not exist" in str(e):
            return True
        try:
            return rzp.subscription.fetch(subscription_id).get("status") in ENDED
        except RAZORPAY_ERRORS as again:
            logger.error(f"A subscription could not be stopped at Razorpay: {type(again).__name__}")
            return False


def _retire(db: Session, rzp, user: User, subscription_id: str) -> None:
    """Stop a subscription that was replaced. If Razorpay does not answer, the next check tries again."""
    left = [s for s in _note(user).get("leftover", []) if s != subscription_id]
    if not stop(rzp, subscription_id):
        left.append(subscription_id)
    _keep(user, leftover=left)
    db.commit()


def apply(db: Session, rzp, user: User, sub: Dict[str, Any]) -> bool:
    """Bring an account in line with a subscription as Razorpay reports it. True if it is now the paid one."""
    notes = sub.get("notes") or {}
    tier, status, sid = notes.get("tier"), sub.get("status"), sub.get("id")
    if not sid or tier not in PLANS or notes.get("user_id") != str(user.id):
        return False
    mine, made = user.razorpay_subscription_id == sid, sub.get("created_at") or 0

    if status in PAID:
        if not mine and running(user) and made < (_note(user).get("since") or 0):
            # Left over from before an upgrade. It must not charge a second time.
            _retire(db, rzp, user, sid)
            return False
        old = user.razorpay_subscription_id if not mine and running(user) else None
        user.subscription_tier, user.razorpay_subscription_id, user.subscription_status = tier, sid, status
        pending = _note(user).get("pending")
        _keep(user, since=made, pending=None if pending and pending.get("id") == sid else pending)
        db.commit()
        if old:
            _retire(db, rzp, user, old)
        return True

    if status in UNPAID and mine:
        user.subscription_tier, user.subscription_status = "free", status
        db.commit()
    return False


def record(db: Session, user: User, payment_id: Optional[str], tier: str, amount: Optional[int] = None) -> None:
    """Keep each payment once, no matter how often Razorpay reports it."""
    if not payment_id or db.query(Payment).filter(Payment.razorpay_payment_id == payment_id).first():
        return
    db.add(Payment(user_id=user.id, razorpay_payment_id=payment_id, amount=(amount or PLANS[tier]["amount"]) / 100,
                   currency=CURRENCY, status="paid", plan=tier, billing_period="monthly"))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()


# ---------- what people do ----------

def begin(db: Session, user: User, tier: str) -> Dict[str, Any]:
    """Start a checkout and return the subscription to pay for."""
    rzp = client()
    try:
        # Someone may have paid and closed the page before it told us.
        pending = _note(user).get("pending")
        if pending:
            try:
                sub = rzp.subscription.fetch(pending["id"])
            except razorpay.errors.BadRequestError:
                sub = {}
            if sub.get("status") in PAID and apply(db, rzp, user, sub) and RANK[tier] <= RANK[tier_of(user)]:
                raise HTTPException(status_code=409, detail="You have already paid for this plan. Reload the page to use it.")
            if sub.get("status") == "created" and pending.get("tier") == tier:
                return sub
        if RANK[tier] <= RANK[tier_of(user)]:
            raise HTTPException(status_code=400, detail="Your account already includes this plan.")
        sub = rzp.subscription.create({
            "plan_id": plan_id(rzp, tier),
            "total_count": 120,  # ten years of months, unless it is cancelled
            "customer_notify": 1,
            "notes": {"user_id": str(user.id), "tier": tier},
        })
    except RAZORPAY_ERRORS as e:
        logger.error(f"Checkout could not be started: {e}")
        raise HTTPException(status_code=502, detail="Razorpay could not start the payment. Nothing was charged. Please try again later.")
    _keep(user, pending={"id": sub["id"], "tier": tier, "at": int(time.time())})
    db.commit()
    return sub


def confirm(db: Session, user: User, subscription_id: str, payment_id: str, signature: str) -> str:
    """Check a finished checkout and open the plan that was really paid for."""
    rzp = client()
    try:
        rzp.utility.verify_subscription_payment_signature({
            "razorpay_subscription_id": subscription_id, "razorpay_payment_id": payment_id, "razorpay_signature": signature})
    except (razorpay.errors.SignatureVerificationError, TypeError):
        raise HTTPException(status_code=400, detail="Invalid payment signature")

    pending = _note(user).get("pending") or {}
    try:
        sub = rzp.subscription.fetch(subscription_id)
        if sub.get("status") == "created":  # the signature proves the payment, the status follows a moment later
            sub = {**sub, "status": "authenticated"}
    except RAZORPAY_ERRORS as e:
        logger.error(f"A paid subscription could not be read at Razorpay: {type(e).__name__}")
        if pending.get("id") != subscription_id:
            raise HTTPException(status_code=502, detail="Your payment went through, but Razorpay did not confirm the plan yet. Reload the page in a minute.")
        sub = {"id": subscription_id, "status": "authenticated", "created_at": pending.get("at"), "notes": {"user_id": str(user.id), "tier": pending.get("tier")}}

    if not apply(db, rzp, user, sub):
        raise HTTPException(status_code=400, detail="This payment does not belong to a running subscription of this account.")
    record(db, user, payment_id, tier_of(user))
    return tier_of(user)


def details(db: Session, user: User) -> Dict[str, Any]:
    """The subscription as the account page shows it, fresh from Razorpay."""
    if tier_of(user) == "free" or not user.razorpay_subscription_id:
        return {"has_subscription": False}
    rzp, sid = client(), user.razorpay_subscription_id
    try:
        sub = rzp.subscription.fetch(sid)
    except RAZORPAY_ERRORS as e:
        logger.error(f"A subscription could not be read at Razorpay: {type(e).__name__}")
        return {"has_subscription": True, "tier": tier_of(user), "status": user.subscription_status, "subscription_id": sid,
                "next_billing_date": "Error fetching live data"}
    apply(db, rzp, user, sub)
    if tier_of(user) == "free":
        return {"has_subscription": False}
    charge = sub.get("charge_at")
    return {
        "has_subscription": True,
        "tier": tier_of(user),
        "amount": PLANS[tier_of(user)]["amount"],
        "currency": CURRENCY,
        "next_billing_date": datetime.fromtimestamp(charge, INDIA).strftime("%B %d, %Y") if charge else "N/A",
        "status": sub.get("status", "unknown"),
        "subscription_id": sid,
    }


def cancel(db: Session, user: User) -> None:
    if not running(user):
        raise HTTPException(status_code=400, detail="No active subscription found")
    if not stop(client(), user.razorpay_subscription_id):
        raise HTTPException(status_code=502, detail="Razorpay did not answer, so nothing was cancelled. Please try again in a minute.")
    user.subscription_tier, user.subscription_status = "free", "cancelled"
    db.commit()


def before_delete(user: User) -> None:
    """Nobody may be charged for an account that no longer exists."""
    open_ones = ([user.razorpay_subscription_id] if running(user) else []) + _note(user).get("leftover", [])
    if not open_ones or not configured():
        return
    rzp = client()
    if not all([stop(rzp, sid) for sid in open_ones]):
        raise HTTPException(status_code=502, detail="Your subscription could not be stopped at Razorpay, so the account was not deleted. Please try again in a minute.")


# ---------- keeping up with Razorpay ----------

def sync(db: Session, user: User) -> None:
    """Now and then, ask Razorpay how a subscription is doing. This works without a webhook."""
    note, now = _note(user), int(time.time())
    pending, leftover = note.get("pending"), note.get("leftover", [])
    if not configured() or not (pending or leftover or running(user)):
        return
    fresh = bool(pending) and now - pending.get("at", 0) < 3600
    if now - note.get("checked", 0) < (CHECK_CHECKOUT_EVERY if fresh else CHECK_EVERY):
        return
    _keep(user, checked=now)
    db.commit()
    rzp = client()
    try:
        for sid in leftover:
            _retire(db, rzp, user, sid)
        if pending:
            sub = rzp.subscription.fetch(pending["id"])
            if not apply(db, rzp, user, sub) and (sub.get("status") in UNPAID or now - pending.get("at", 0) > 7 * 86400):
                _keep(user, pending=None)
                db.commit()
        if running(user):
            apply(db, rzp, user, rzp.subscription.fetch(user.razorpay_subscription_id))
    except RAZORPAY_ERRORS as e:
        logger.warning(f"Razorpay could not be asked about a subscription: {e}")


def webhook(db: Session, body: bytes, signature: Optional[str]) -> str:
    """A message from Razorpay about a renewal, a failed charge or a cancellation."""
    secret = (settings.RAZORPAY_WEBHOOK_SECRET or "").strip()
    if not secret:
        raise HTTPException(status_code=503, detail="The webhook secret is not set.")
    good = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(good.encode(), (signature or "").encode()):
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    data = json.loads(body)
    payload = data.get("payload") or {}
    sub = (payload.get("subscription") or {}).get("entity") or {}
    try:
        owner = uuid.UUID(str((sub.get("notes") or {}).get("user_id")))
    except ValueError:
        return "ignored"
    user = db.query(User).filter(User.id == owner).first()
    if not user or not configured():
        return "ignored"
    rzp = client()
    try:
        # Messages can arrive late or twice, so the current state counts and not the one in the message.
        sub = rzp.subscription.fetch(sub["id"])
    except RAZORPAY_ERRORS as e:
        logger.warning(f"Using the state from the webhook itself: {e}")
    apply(db, rzp, user, sub)
    paid, tier = (payload.get("payment") or {}).get("entity") or {}, (sub.get("notes") or {}).get("tier")
    if data.get("event") == "subscription.charged" and tier in PLANS:
        record(db, user, paid.get("id"), tier, paid.get("amount"))
    return "ok"
