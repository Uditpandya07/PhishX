"""Payments against a stand-in for Razorpay. Nothing here touches the network or a real database."""
import hashlib
import hmac
import json
import time

import pytest
import razorpay
import requests
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api import deps
from app.api.v1.endpoints import payments, users
from app.core.config import settings
from app.db.models import Payment, User
from app.db.session import Base
from app.services import billing

KEY, SECRET, HOOK = "rzp_test_" + "a" * 14, "s" * 24, "hook-secret"


class FakeRazorpay:
    """Behaves like Razorpay as far as PhishX uses it."""

    def __init__(self):
        self.plans, self.subs, self.down, self.clock = [], {}, False, 1_800_000_000
        self.plan = self.subscription = self
        self.utility = razorpay.Client(auth=(KEY, SECRET)).utility

    def _up(self):
        if self.down:
            raise requests.ConnectionError("no answer")

    def all(self, data):
        self._up()
        return {"items": self.plans}

    def create(self, data):
        self._up()
        self.clock += 10
        if "period" in data:
            self.plans.append({**data, "id": f"plan_{len(self.plans) + 1}"})
            return self.plans[-1]
        sid = f"sub_{len(self.subs) + 1}"
        self.subs[sid] = {**data, "id": sid, "status": "created", "created_at": self.clock, "charge_at": self.clock + 30 * 86400}
        return dict(self.subs[sid])

    def fetch(self, sid):
        self._up()
        if sid not in self.subs:
            raise razorpay.errors.BadRequestError("The id provided does not exist")
        return dict(self.subs[sid])

    def cancel(self, sid):
        self._up()
        if sid not in self.subs:
            raise razorpay.errors.BadRequestError("The id provided does not exist")
        if self.subs[sid]["status"] in ("cancelled", "expired"):
            raise razorpay.errors.BadRequestError("Subscription is not cancellable in cancelled status.")
        self.subs[sid]["status"] = "cancelled"


def signed(sid, payment):
    return hmac.new(SECRET.encode(), f"{payment}|{sid}".encode(), hashlib.sha256).hexdigest()


class World:
    def __init__(self, db, api, rzp):
        self.db, self.api, self.rzp, self.who = db, api, rzp, None

    def join(self, email):
        user = User(email=email, name="Test", subscription_tier="free", is_verified=True)
        self.db.add(user)
        self.db.commit()
        self.who = user.id
        return user

    @property
    def me(self):
        self.db.expire_all()
        return self.db.get(User, self.who)

    def start(self, plan):
        return self.api.post("/payments/create-subscription", json={"plan_id": plan})

    def verify(self, sid, payment, claim="pro", signature=None):
        return self.api.post("/payments/verify-payment", json={
            "razorpay_payment_id": payment, "razorpay_subscription_id": sid,
            "razorpay_signature": signature or signed(sid, payment), "plan_id": claim})

    def buy(self, plan, payment="pay_1"):
        sid = self.start(plan).json()["subscription_id"]
        self.rzp.subs[sid]["status"] = "active"
        assert self.verify(sid, payment, plan).status_code == 200
        return sid

    def hook(self, event, sid, payment=None, secret=HOOK):
        payload = {"subscription": {"entity": dict(self.rzp.subs[sid])}}
        if payment:
            payload["payment"] = {"entity": {"id": payment, "amount": 99900}}
        body = json.dumps({"event": event, "payload": payload}).encode()
        return self.api.post("/payments/webhook", content=body, headers={
            "X-Razorpay-Signature": hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()})

    def later(self, seconds):
        user = self.me
        note = billing._note(user)
        billing._keep(user, checked=note.get("checked", 0) - seconds, pending=note.get("pending") and {**note["pending"], "at": note["pending"]["at"] - seconds})
        self.db.commit()


@pytest.fixture
def world(monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    db, rzp = sessionmaker(bind=engine)(), FakeRazorpay()
    for name, value in {"KEY_ID": KEY, "KEY_SECRET": SECRET, "WEBHOOK_SECRET": HOOK, "PRO_PLAN_ID": None, "ENTERPRISE_PLAN_ID": None}.items():
        monkeypatch.setattr(settings, f"RAZORPAY_{name}", value)
    monkeypatch.setattr(razorpay, "Client", lambda **kw: rzp)
    billing._plan_ids.clear()
    app = FastAPI()
    app.include_router(payments.router, prefix="/payments")
    app.include_router(users.router, prefix="/users")
    w = World(db, TestClient(app), rzp)
    app.dependency_overrides[deps.get_db] = lambda: db
    app.dependency_overrides[deps.get_current_active_user] = lambda: db.get(User, w.who)
    w.join("one@example.com")
    yield w
    db.close()


def test_without_keys_people_get_a_clear_answer(world, monkeypatch):
    for key, secret in [(None, None), ("", ""), ("rzp_test_...", "your-secret...")]:
        monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", key)
        monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", secret)
        r = world.start("pro")
        assert r.status_code == 503 and "not open yet" in r.json()["detail"]
    assert world.api.get("/users/me").status_code == 200


def test_paying_opens_the_plan_and_keeps_the_payment(world):
    r = world.start("pro").json()
    assert r["key_id"] == KEY and r["amount"] == 99900 and r["currency"] == "INR"
    world.rzp.subs[r["subscription_id"]]["status"] = "active"
    assert world.verify(r["subscription_id"], "pay_1").json() == {"status": "success", "tier": "pro"}
    world.verify(r["subscription_id"], "pay_1")
    assert world.me.subscription_tier == "pro"
    assert [(p.amount, p.plan) for p in world.db.query(Payment)] == [(999.0, "pro")]
    got = world.api.get("/payments/subscription").json()
    assert got["has_subscription"] and got["status"] == "active" and got["next_billing_date"] != "N/A"


def test_the_browser_cannot_choose_a_better_plan_than_it_paid_for(world):
    sid = world.start("pro").json()["subscription_id"]
    world.rzp.subs[sid]["status"] = "active"
    assert world.verify(sid, "pay_1", claim="enterprise").json()["tier"] == "pro"
    assert world.me.subscription_tier == "pro"


def test_wrong_signatures_and_unknown_plans_are_refused(world):
    sid = world.start("pro").json()["subscription_id"]
    assert world.verify(sid, "pay_1", signature="0" * 64).status_code == 400
    assert world.verify(sid, "pay_1", signature="é").status_code == 400
    assert world.start("free").status_code == 422
    assert world.me.subscription_tier == "free"


def test_a_payment_cannot_be_used_by_someone_else_or_after_cancelling(world):
    sid = world.buy("pro")
    first = world.who
    world.join("two@example.com")
    assert world.verify(sid, "pay_1").status_code == 400
    assert world.me.subscription_tier == "free"
    world.who = first
    assert world.api.post("/payments/cancel-subscription").status_code == 200
    assert world.me.subscription_tier == "free"
    assert world.verify(sid, "pay_1").status_code == 400
    assert world.me.subscription_tier == "free"


def test_plans_are_made_once_and_can_be_set_by_hand(world, monkeypatch):
    world.start("pro")
    billing._plan_ids.clear()
    world.join("two@example.com")
    world.start("pro")
    assert len(world.rzp.plans) == 1 and world.rzp.plans[0]["item"]["name"] == "PhishX Pro"
    monkeypatch.setattr(settings, "RAZORPAY_ENTERPRISE_PLAN_ID", "plan_mine")
    sid = world.start("enterprise").json()["subscription_id"]
    assert world.rzp.subs[sid]["plan_id"] == "plan_mine" and len(world.rzp.plans) == 1


def test_an_unpaid_checkout_is_used_again(world):
    assert world.start("pro").json()["subscription_id"] == world.start("pro").json()["subscription_id"]


def test_moving_up_stops_the_old_subscription(world):
    old = world.buy("pro")
    new = world.buy("enterprise", "pay_2")
    assert world.me.subscription_tier == "enterprise" and world.me.razorpay_subscription_id == new
    assert world.rzp.subs[old]["status"] == "cancelled" and world.rzp.subs[new]["status"] == "active"
    assert world.start("pro").status_code == 400 and world.start("enterprise").status_code == 400


def test_an_old_subscription_that_could_not_be_stopped_is_stopped_later(world, monkeypatch):
    old = world.buy("pro")
    real = world.rzp.cancel
    monkeypatch.setattr(world.rzp, "cancel", lambda sid: (_ for _ in ()).throw(requests.Timeout("slow")))
    world.buy("enterprise", "pay_2")
    assert world.rzp.subs[old]["status"] == "active" and world.me.subscription_tier == "enterprise"
    monkeypatch.setattr(world.rzp, "cancel", real)
    world.later(7 * 3600)
    world.api.get("/users/me")
    assert world.rzp.subs[old]["status"] == "cancelled" and world.me.subscription_tier == "enterprise"
    assert billing._note(world.me)["leftover"] == []


def test_a_late_message_about_the_old_plan_does_not_undo_an_upgrade(world):
    old = world.buy("pro")
    new = world.buy("enterprise", "pay_2")
    world.hook("subscription.cancelled", old)
    world.rzp.subs[old]["status"] = "active"
    world.hook("subscription.charged", old, "pay_3")
    assert world.me.subscription_tier == "enterprise" and world.me.razorpay_subscription_id == new
    assert world.rzp.subs[old]["status"] == "cancelled"


def test_paying_and_closing_the_page_still_opens_the_plan(world):
    sid = world.start("pro").json()["subscription_id"]
    world.rzp.subs[sid]["status"] = "active"
    world.api.get("/users/me")
    assert world.me.subscription_tier == "pro"


def test_paying_and_clicking_again_does_not_charge_twice(world):
    sid = world.start("pro").json()["subscription_id"]
    world.rzp.subs[sid]["status"] = "active"
    assert world.start("pro").status_code == 409
    assert world.me.subscription_tier == "pro" and len(world.rzp.subs) == 1


def test_failed_renewals_are_noticed_without_a_webhook(world):
    sid = world.buy("pro")
    world.rzp.subs[sid]["status"] = "pending"
    world.later(7 * 3600)
    world.api.get("/users/me")
    assert world.me.subscription_tier == "pro"
    world.rzp.subs[sid]["status"] = "halted"
    world.api.get("/users/me")
    assert world.me.subscription_tier == "pro"  # asked a moment ago, so not again yet
    world.later(7 * 3600)
    assert world.api.get("/users/me").json()["subscription_tier"] == "free"
    world.rzp.subs[sid]["status"] = "active"
    world.later(7 * 3600)
    assert world.api.get("/users/me").json()["subscription_tier"] == "pro"


def test_the_webhook_works_at_once_and_only_with_the_right_secret(world, monkeypatch):
    sid = world.start("pro").json()["subscription_id"]
    world.rzp.subs[sid]["status"] = "active"
    assert world.hook("subscription.charged", sid, "pay_1", secret="wrong").status_code == 400
    assert world.me.subscription_tier == "free"
    for _ in range(2):
        assert world.hook("subscription.charged", sid, "pay_1").json() == {"status": "ok"}
    assert world.me.subscription_tier == "pro" and world.db.query(Payment).count() == 1
    world.rzp.subs[sid]["status"] = "halted"
    world.hook("subscription.halted", sid)
    assert world.me.subscription_tier == "free"
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", None)
    assert world.hook("subscription.charged", sid).status_code == 503


def test_messages_about_other_things_are_ignored(world):
    for payload in ({}, {"payment": {"entity": {"id": "pay_9"}}}, {"subscription": {"entity": {"id": "sub_x", "notes": []}}}):
        body = json.dumps({"event": "payment.captured", "payload": payload}).encode()
        r = world.api.post("/payments/webhook", content=body, headers={"X-Razorpay-Signature": hmac.new(HOOK.encode(), body, hashlib.sha256).hexdigest()})
        assert r.json() == {"status": "ignored"}


def test_when_razorpay_is_down_nothing_changes_by_accident(world):
    world.rzp.down = True
    assert world.start("pro").status_code == 502
    world.rzp.down = False
    sid = world.start("pro").json()["subscription_id"]
    world.rzp.down = True
    assert world.verify(sid, "pay_1").json()["tier"] == "pro"  # the signature is proof enough
    world.later(7 * 3600)
    assert world.api.get("/users/me").json()["subscription_tier"] == "pro"
    assert world.api.get("/payments/subscription").json()["has_subscription"]
    assert world.api.post("/payments/cancel-subscription").status_code == 502
    assert world.me.subscription_tier == "pro"
    assert world.api.delete("/users/me").status_code == 502
    assert world.me is not None


def test_deleting_an_account_ends_the_subscription(world):
    sid = world.buy("pro")
    assert world.api.delete("/users/me").status_code == 200
    assert world.rzp.subs[sid]["status"] == "cancelled" and world.me is None


def test_plans_given_by_hand_are_left_alone(world):
    user = world.me
    user.subscription_tier = "enterprise"
    world.db.commit()
    assert world.api.get("/users/me").json()["subscription_tier"] == "enterprise"
    assert world.api.get("/payments/subscription").json() == {"has_subscription": False}
    assert world.api.post("/payments/cancel-subscription").status_code == 400


def test_the_real_client_gives_up_after_a_while(monkeypatch):
    seen = {}
    monkeypatch.setattr(requests.Session, "request", lambda self, *a, **kw: seen.update(kw) or time.time())
    billing._Session().get("https://example.com")
    assert seen["timeout"] == (4, 8)
