"""Google login against a stand-in for Google. Nothing here touches the network or a real database."""
import base64
import hashlib
from types import SimpleNamespace
from urllib.parse import parse_qs, urlsplit

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api import deps
from app.api.v1.endpoints import auth, users
from app.db.models import User
from app.db.session import Base

SECRET = "s" * 43
CHALLENGE = base64.urlsafe_b64encode(hashlib.sha256(SECRET.encode()).digest()).rstrip(b"=").decode()


class FakeGoogle:
    async def __aenter__(self):
        return self

    async def __aexit__(self, *_):
        pass

    async def post(self, *_, data, **__):
        ok = data["code"] == "good"
        return SimpleNamespace(json=lambda: {"access_token": "x"} if ok else {"error": "invalid_grant"})

    async def get(self, *_, **__):
        return SimpleNamespace(json=lambda: {"email": "maya@example.com", "name": "Maya"})


@pytest.fixture
def api(monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    make = sessionmaker(bind=engine)

    def db():
        session = make()
        try:
            yield session
        finally:
            session.close()

    async def no_limit():
        pass

    app = FastAPI()
    app.include_router(auth.router, prefix="/auth")
    app.include_router(users.router, prefix="/users")
    app.dependency_overrides[deps.get_db] = db
    app.dependency_overrides[auth.auth_limiter] = no_limit
    monkeypatch.setattr(auth.httpx, "AsyncClient", FakeGoogle)
    client = TestClient(app, follow_redirects=False)
    client.make = make
    return client


def state_for(api, challenge=CHALLENGE):
    asked = parse_qs(urlsplit(api.get("/auth/google/login", params={"challenge": challenge}).headers["location"]).query)
    return asked.get("state", [None])[0]


def come_back(api, **params):
    """Return from Google the way a browser that refuses the cookie does."""
    reply = api.get("/auth/callback", params={"code": "good", **params})
    api.cookies.clear()
    return urlsplit(reply.headers["location"])


def code_for(api):
    return come_back(api, state=state_for(api)).fragment.removeprefix("google=")


def finish(api, code, verifier=SECRET):
    return api.post("/auth/google/finish", json={"code": code, "verifier": verifier})


def me(api, token):
    return api.get("/users/me", headers={"Authorization": f"Bearer {token}"})


def test_login_works_when_the_browser_refuses_the_cookie(api):
    done = finish(api, code_for(api))
    assert done.status_code == 200
    answer = me(api, done.json()["access_token"])
    assert answer.status_code == 200 and answer.json()["email"] == "maya@example.com"


def test_the_cookie_is_still_set(api):
    reply = api.get("/auth/callback", params={"code": "good", "state": state_for(api)})
    assert "access_token=" in reply.headers["set-cookie"] and "HttpOnly" in reply.headers["set-cookie"]


def test_a_login_started_the_old_way_gets_no_code(api):
    assert come_back(api).fragment == ""


def test_the_code_is_worth_nothing_without_the_secret(api):
    assert finish(api, code_for(api), "x" * 43).status_code == 400


def test_neither_note_works_as_an_access_token(api):
    assert me(api, code_for(api)).status_code == 403
    assert me(api, state_for(api)).status_code == 403


def test_other_tokens_do_not_work_as_a_code(api):
    token = finish(api, code_for(api)).json()["access_token"]
    for wrong in (token, state_for(api), "nonsense"):
        assert finish(api, wrong).status_code == 400


def test_an_old_code_is_refused(api, monkeypatch):
    note = auth._note
    monkeypatch.setattr(auth, "_note", lambda audience, minutes, **c: note(audience, -1 if audience == auth.GOOGLE_HANDOFF else minutes, **c))
    assert finish(api, code_for(api)).status_code == 400


@pytest.mark.parametrize("params", [{"error": "access_denied"}, {"code": "bad"}, {"code": "good", "state": "made-up"}])
def test_cancelled_or_broken_logins_say_so(api, params):
    reply = api.get("/auth/callback", params=params)
    assert reply.status_code == 307 and "error=google_auth_failed" in reply.headers["location"]
    with api.make() as db:
        assert db.query(User).count() == 0


def test_a_malformed_challenge_is_ignored(api):
    assert state_for(api, "too-short") is None
