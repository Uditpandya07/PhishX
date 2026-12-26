"""Phyloc's rules, engine and endpoints. Nothing here uses the network."""
import asyncio
import json
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_current_active_user, get_db, get_optional_user
from app.api.v1.endpoints import phyloc as endpoints
from app.db.models import PhylocBulkJob, PhylocLookup, User
from app.db.session import Base
from app.main import app
from app.services.phyloc import engine
from app.services.phyloc.address import check_syntax, read_address
from app.services.phyloc.domains import split_domain, to_ascii
from app.services.phyloc.jobs import fail_interrupted_jobs, run_bulk_job
from app.services.phyloc.legacy import explain_score_v1
from app.services.phyloc.lookalike import check_lookalike
from app.services.phyloc.patterns import analyze_patterns
from app.services.phyloc.scoring import CEILINGS, WEIGHTS, explain_score, get_verdict
from app.services.phyloc.sources.dns import read_sender_rules

HEALTHY_DNS = {
    "mx": {"hasMx": True, "mxRecords": [{"exchange": "mx.example.com", "priority": 10}]},
    "senderRules": {"known": True, "spf": {"ending": "-all"}, "dmarc": {"policy": "reject"}},
}
OLD_REPORT = {
    "email": "old@example.com",
    "syntax": {"valid": True, "local": "old", "domain": "example.com"},
    "patterns": [],
    "dns": {"mx": {"hasMx": True, "mxRecords": []}, "dns": {"hasARecord": True}},
    "disposable": {"isDisposable": True},
    "scores": {"emailrep": {"score": 0, "error": "Status 401"}, "leakcheck": {"score": 0}, "xposedornot": {"score": 0}},
    "trustScore": 15,
    "verdict": "High Risk",
    "riskLevel": "High Risk",
    "signals": ["DISPOSABLE_EMAIL"],
}


# ─── Rules ───────────────────────────────────────────────────────────────────

@pytest.mark.parametrize("text", ["hello", "hello world", "is this safe?", "a@b", "a@@b.com", "a b@c.com", ".a@b.com", "a@-b.com", "a@b.123", "a@b.com, c@d.com", ""])
def test_words_and_broken_addresses_are_refused(text):
    assert check_syntax(read_address(text))["valid"] is False


@pytest.mark.parametrize("text, address", [
    ("  Maria@Company.com ", "maria@company.com"),
    ("Maria Lopez <maria@company.com>", "maria@company.com"),
    ("mailto:maria@company.com", "maria@company.com"),
    ("o'neil+news@mail.company.co.uk", "o'neil+news@mail.company.co.uk"),
    ("info@bücher.de", "info@bücher.de"),
])
def test_addresses_are_read_as_people_write_them(text, address):
    assert read_address(text) == address
    assert check_syntax(address)["valid"] is True


def test_domains():
    assert split_domain("mail.example.co.uk") == ("example.co.uk", "example", "uk", ["mail"])
    assert split_domain("example.com").registrable == "example.com"
    assert to_ascii("bücher.de") == "xn--bcher-kva.de"


@pytest.mark.parametrize("address, name, strength", [
    ("billing@paypa1.com", "paypal", "strong"),
    ("billing@pаypal.com", "paypal", "strong"),  # The first "а" is Cyrillic.
    ("help@micros0ft-support.com", "microsoft", "strong"),
    ("team@paypal.com.secure-login.net", "paypal", "strong"),
    ("paypal-support@gmail.com", "paypal", "strong"),
    ("info@stripes.com", "stripe", "weak"),
    ("service@paypal.com", None, None),
    ("maria@gmail.com", None, None),
    ("hello@greengarden.org", None, None),
])
def test_lookalikes(address, name, strength):
    found = check_lookalike(*address.split("@"))
    assert (found["match"], found.get("strength")) == (name, strength)


def test_patterns():
    assert analyze_patterns("maria.lopez", "company.com") == []
    assert analyze_patterns("support", "company.com") == ["Role-based email account"]
    assert analyze_patterns("support", "gmail.com") == ["Role name at a free mail provider"]
    assert "Random-looking name" in analyze_patterns("xkqzwrtb", "company.com")
    assert "Suspicious top-level domain" in analyze_patterns("maria", "company.top")


def test_sender_rules():
    rules = read_sender_rules(["google-site-verification=x", "v=spf1 include:_spf.example.com ~all"], ["v=DMARC1; p=reject"])
    assert rules == {"spf": {"ending": "~all"}, "dmarc": {"policy": "reject"}}
    assert read_sender_rules([], []) == {"spf": None, "dmarc": None}


def healthy(**changes):
    return {
        "syntax": {"valid": True, "local": "maria", "domain": "example.com"},
        "patterns": [],
        "dns": {"domain": "example.com", **HEALTHY_DNS},
        "registration": {"ageDays": 9000, "onHold": False},
        "threatfeeds": {"listed": False},
        "spamreports": {"reported": False, "reports": 0, "confidence": 0},
        "lookalike": {"match": None},
        "disposable": {"isDisposable": False},
        "leakcheck": None,
        "xposedornot": None,
        "scores": {"leakcheck": {}, "xposedornot": {}, "emailrep": {"error": "No API key set"}},
        **changes,
    }


def test_weights_add_up_to_one():
    assert sum(WEIGHTS.values()) == pytest.approx(1)


def test_a_healthy_address_is_safe():
    assert get_verdict(explain_score(healthy())["score"]) == "Safe"


@pytest.mark.parametrize("cap, changes", [
    ("threat_listed", {"threatfeeds": {"listed": True}}),
    ("disposable", {"disposable": {"isDisposable": True}}),
    ("spam_reported", {"spamreports": {"reported": True, "reports": 9, "confidence": 80}}),
    ("no_mail_server", {"dns": {"domain": "example.com", "mx": {"hasMx": False}}}),
    ("new_domain", {"registration": {"ageDays": 3}}),
    ("lookalike", {"lookalike": {"match": "paypal", "kind": "lettering", "strength": "strong"}}),
])
def test_some_findings_set_a_ceiling(cap, changes):
    scored = explain_score(healthy(**changes))
    assert (scored["cap"], scored["score"]) == (cap, CEILINGS[cap])


def test_a_source_that_did_not_answer_is_left_out():
    scored = explain_score(healthy(dns={"error": "DNS did not answer"}))
    dns = next(component for component in scored["components"] if component["id"] == "dns")
    assert dns == {"id": "dns", "weight": 0.2, "score": None, "available": False}
    assert scored["score"] == 100


def test_old_reports_are_explained_with_the_score_they_were_given():
    explained = explain_score_v1(OLD_REPORT)
    assert (explained["score"], explained["cap"]) == (OLD_REPORT["trustScore"], "disposable")


# ─── Engine and endpoints ────────────────────────────────────────────────────

database = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
open_session = sessionmaker(bind=database)


@pytest.fixture(autouse=True)
def sources(monkeypatch):
    """Stands in for every outside source. Tests change the answers."""
    answers = {
        "analyze_dns": {"domain": "example.com", **HEALTHY_DNS},
        "check_threat_feeds": {"listed": False, "listedBy": [], "asked": ["Quad9"]},
        "check_registration": {"supported": True, "registered": True, "onHold": False, "ageDays": 9000},
        "check_spam_reports": {"reported": False, "reports": 0, "confidence": 0, "lastSeen": None},
        "check_disposable": {"isDisposable": False, "source": "Not on any list"},
        "query_leakcheck": None,
        "query_xposedornot": None,
    }
    calls = []

    def stand_in(name):
        async def ask(*_):
            calls.append(name)
            if isinstance(answers[name], Exception):
                raise answers[name]
            return answers[name]
        return ask

    for name in answers:
        monkeypatch.setattr(engine, name, stand_in(name))
    monkeypatch.setattr(engine.settings, "EMAILREP_API_KEY", None)
    engine._cache.clear()
    answers["calls"] = calls
    return answers


@pytest.fixture
def client(monkeypatch):
    Base.metadata.drop_all(database)
    Base.metadata.create_all(database)

    def session():
        with open_session() as db:
            yield db

    for limiter in (endpoints.phyloc_limiter, endpoints.public_limiter):
        monkeypatch.setitem(app.dependency_overrides, limiter, lambda: None)
    monkeypatch.setitem(app.dependency_overrides, get_db, session)
    return TestClient(app)


@pytest.fixture
def sign_in(monkeypatch):
    def as_new_user():
        with open_session() as db:
            user = User(email=f"{uuid.uuid4().hex}@example.com", password_hash="x", name="Test")
            db.add(user)
            db.commit()
            db.refresh(user)
            db.expunge(user)
        for dependency in (get_optional_user, get_current_active_user):
            monkeypatch.setitem(app.dependency_overrides, dependency, lambda: user)
        return user
    return as_new_user


def check(client, email, **options):
    return client.post("/api/v1/phyloc/lookups", json={"email": email, **options})


def test_a_word_is_refused_and_asks_no_source(client, sources):
    response = check(client, "hello world")
    assert response.status_code == 400
    assert "not an email address" in response.json()["detail"]
    assert sources["calls"] == []


def test_guest_checks_are_not_saved(client):
    lookup = check(client, "Maria <maria@example.com>").json()["lookup"]
    assert (lookup["email"], lookup["verdict"]) == ("maria@example.com", "Safe")
    assert "id" not in lookup
    with open_session() as db:
        assert db.query(PhylocLookup).count() == 0


def test_answers_arrive_one_source_at_a_time(client):
    response = client.post("/api/v1/phyloc/lookups", json={"email": "maria@example.com"}, headers={"Accept": "application/x-ndjson"})
    events = [json.loads(line) for line in response.text.splitlines()]
    assert {event["component"]["id"] for event in events[:-1]} == set(WEIGHTS)
    assert events[-1]["type"] == "result"
    assert events[-1]["lookup"]["breakdown"]["score"] == events[-1]["lookup"]["trustScore"]


def test_a_failing_source_does_not_stop_the_check(client, sources):
    sources["check_threat_feeds"] = RuntimeError("No threat feed answered")
    lookup = check(client, "maria@example.com").json()["lookup"]
    assert lookup["threatfeeds"] == {"error": "No answer"}
    assert lookup["verdict"] == "Safe"
    # The gap is filled next time, because an incomplete answer is not kept.
    sources["check_threat_feeds"] = {"listed": True, "listedBy": ["Quad9"], "asked": ["Quad9"]}
    assert check(client, "maria@example.com").json()["lookup"]["verdict"] == "Critical Risk"


def test_complete_answers_are_kept_until_a_fresh_check(client, sources):
    check(client, "maria@example.com")
    asked = len(sources["calls"])
    assert check(client, "maria@example.com").json()["lookup"]["cached"] is True
    assert len(sources["calls"]) == asked
    assert "cached" not in check(client, "maria@example.com", fresh=True).json()["lookup"]
    assert len(sources["calls"]) == 2 * asked


def test_history_belongs_to_one_account(client, sign_in):
    sign_in()
    lookup = check(client, "maria@example.com").json()["lookup"]
    assert client.get(f"/api/v1/phyloc/lookups/{lookup['id']}").json()["lookup"]["email"] == "maria@example.com"
    assert len(client.get("/api/v1/phyloc/lookups").json()["lookups"]) == 1
    dashboard = client.get("/api/v1/phyloc/dashboard").json()
    assert dashboard["lookups"][0]["id"] == dashboard["latestLookup"]["id"] == lookup["id"]
    assert dashboard["metrics"]["totalLookups"] == 1
    assert dashboard["lookups"][0]["createdAt"].endswith("+00:00")

    sign_in()
    assert client.get(f"/api/v1/phyloc/lookups/{lookup['id']}").status_code == 404
    assert client.get("/api/v1/phyloc/lookups/not-an-id").status_code == 404
    assert client.get("/api/v1/phyloc/dashboard").json()["lookups"] == []


def test_guests_have_no_history(client):
    assert client.get("/api/v1/phyloc/dashboard").json()["lookups"] == []
    assert client.get("/api/v1/phyloc/lookups").status_code == 401
    assert client.post("/api/v1/phyloc/bulk-jobs", json={"emails": ["maria@example.com"]}).status_code == 401


def test_old_reports_open_with_an_explanation(client, sign_in):
    user = sign_in()
    with open_session() as db:
        db.add(PhylocLookup(user_id=user.id, email="old@example.com", verdict="High Risk", trust_score=15, risk_level="High Risk", analysis_data=OLD_REPORT))
        db.commit()
    latest = client.get("/api/v1/phyloc/dashboard").json()["latestLookup"]
    assert (latest["trustScore"], latest["breakdown"]["cap"]) == (15, "disposable")


def test_bulk_checks_skip_what_is_not_an_address(client, sign_in, monkeypatch):
    sign_in()

    async def run_here(job_id, emails):
        await run_bulk_job(job_id, emails, open_session)

    monkeypatch.setattr(endpoints, "run_bulk_job", run_here)
    started = client.post("/api/v1/phyloc/bulk-jobs", json={"emails": ["maria@example.com", "hello", "", "li@example.com"]}).json()
    assert started["skipped"] == ["hello"]
    job = client.get(f"/api/v1/phyloc/bulk-jobs/{started['job']['id']}").json()["job"]
    assert (job["status"], job["progress"], job["total"]) == ("completed", 100, 2)
    assert [result["email"] for result in job["results"]] == ["maria@example.com", "li@example.com"]
    assert client.post("/api/v1/phyloc/bulk-jobs", json={"emails": ["hello"]}).status_code == 400


def test_a_restart_closes_unfinished_bulk_checks(client, sign_in):
    user = sign_in()
    with open_session() as db:
        db.add(PhylocBulkJob(user_id=user.id, name="Bulk", status="processing", progress=50, summary="", emails=["a@example.com", "b@example.com"], results=[{}]))
        db.commit()
    fail_interrupted_jobs(open_session)
    job = client.get("/api/v1/phyloc/dashboard").json()["bulkJobs"][0]
    assert (job["status"], job["summary"]) == ("failed", "Stopped by a server restart after 1 of 2 addresses.")


def test_the_breach_list(client, monkeypatch):
    async def catalogue():
        return {"Adobe": {"name": "Adobe", "domain": "adobe.com"}}

    async def unavailable():
        raise RuntimeError("XposedOrNot answered HTTP 503")

    monkeypatch.setattr(endpoints, "breach_catalogue", catalogue)
    assert client.get("/api/v1/phyloc/breaches").json() == {"breaches": [{"name": "Adobe", "domain": "adobe.com"}]}
    monkeypatch.setattr(endpoints, "breach_catalogue", unavailable)
    assert client.get("/api/v1/phyloc/breaches").status_code == 502


def test_known_throwaway_domains_need_no_lookup():
    from app.services.phyloc.sources.disposable import check_disposable

    async def no_servers():
        raise AssertionError("The list should have settled it")

    assert asyncio.run(check_disposable("mailinator.com", no_servers))["isDisposable"] is True
