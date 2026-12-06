import os
import tempfile
import unittest
from dataclasses import replace
from pathlib import Path
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url

from app.domain.entities import UserAccount
from app.infrastructure.database import user_accounts
from app.infrastructure.tokens import hasher
from app.main import create_app
from app.settings import load_settings

API_ROOT = "/api/v1"
TEST_PASSWORD = "local-test-password-not-used-in-demo"
USERNAMES = {
    "household-1": "hane", "owner-1": "konut", "carrier-1": "nakliye", "municipality-1": "belediye",
}


class DemoApiTest(unittest.TestCase):
    def setUp(self):
        configured_url = os.environ.get("TEST_DATABASE_URL")
        if configured_url:
            self.database_url = self.create_postgis_schema(configured_url)
        else:
            tmp = self.enterContext(tempfile.TemporaryDirectory())
            self.database_url = f"sqlite:///{Path(tmp) / 'test.sqlite3'}"
        settings = load_settings()
        self.config = replace(
            settings,
            redis_url=settings.redis_url if os.environ.get("TEST_USE_REDIS") else None,
            redis_namespace=f"geciciyuva-tests-{uuid4().hex}",
            demo_password=TEST_PASSWORD, login_limit=40,
        )
        self.client = self.enterContext(TestClient(create_app(self.database_url, config=self.config)))
        self.tokens = {}


    def create_postgis_schema(self, url):
        schema = f"demo_test_{uuid4().hex}"
        engine = create_engine(url)
        self.addCleanup(engine.dispose)

        def drop_schema():
            with engine.begin() as connection:
                connection.exec_driver_sql(f"DROP SCHEMA {schema} CASCADE")

        with engine.begin() as connection:
            connection.exec_driver_sql("CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA public")
            connection.exec_driver_sql(f"CREATE SCHEMA {schema}")
        self.addCleanup(drop_schema)
        return make_url(url).update_query_dict(
            {"options": f"-csearch_path={schema},public"}
        ).render_as_string(hide_password=False)

    def auth_header(self, actor):
        if actor not in self.tokens:
            username = USERNAMES.get(actor)
            if not username:
                username = actor
                role = "household"
                with self.client.app.state.open_repository() as repo:
                    if repo.get_carrier(actor):
                        role = "carrier"
                    account = UserAccount(actor, username, role, actor, hasher.hash(TEST_PASSWORD))
                    repo.seed(((user_accounts, account),))
            login = self.client.post(f"{API_ROOT}/auth/login", json={
                "username": username, "password": TEST_PASSWORD,
            })
            self.assertEqual(login.status_code, 200, login.text)
            self.tokens[actor] = login.json()["access_token"]
        return {"Authorization": f"Bearer {self.tokens[actor]}"}

    def get(self, path, expected=200, actor=None):
        if actor is None:
            route = path.split("?")[0].split("/")
            actor = "household-1"
            if route[1] == "evacuations" or route == ["", "households"]:
                actor = "municipality-1"
            if route[1] in ("households", "carriers") and len(route) > 2 and route[2] != "missing":
                actor = route[2]
            if route[1] == "matches":
                actor = "owner-1"
        response = self.client.get(f"{API_ROOT}{path}", headers=self.auth_header(actor))
        self.assertEqual(response.status_code, expected, response.text)
        return response.json()

    def send(self, method, path, data=None, expected=200, actor=None):
        if actor is None:
            route = path.split("?")[0].split("/")
            if route[1] == "evacuations" or (method == "POST" and len(route) == 2 and route[1] in ("households", "carriers")):
                actor = "municipality-1"
            elif route[1] == "housing":
                actor = data["owner_id"]
            elif route[1] == "carriers":
                actor = route[2]
            elif route[1] == "moves":
                actor = data["carrier_id"]
            elif route[1] == "matches" and route[-1] != "schedule":
                actor = data.get("owner_id") or data["household_id"]
            else:
                actor = "household-1"
        response = self.client.request(method, f"{API_ROOT}{path}", json=data, headers=self.auth_header(actor))
        self.assertEqual(response.status_code, expected, response.text)
        if expected != 204:
            return response.json()

    def accept(self, household="household-1", listing="home-1"):
        return self.send("POST", "/matches", {
            "household_id": household, "listing_id": listing, "decision": "accept",
        })

    def owner_accept(self, match_id, expected=200):
        return self.send("POST", f"/matches/{match_id}/decision", {
            "owner_id": "owner-1", "decision": "accept",
        }, expected)

    def test_openapi_describes_versioned_resource_groups(self):
        spec = self.client.get("/openapi.json").json()
        groups = {
            "/health": "Sistem",
            "/households": "Haneler",
            "/housing/recommendations": "Konutlar",
            "/carriers": "Nakliye Firmaları",
            "/evacuations": "Tahliyeler",
            "/matches": "Eşleşmeler",
            "/households/{household_id}/move-status": "Taşınmalar",
        }
        for path, tag in groups.items():
            self.assertEqual(spec["paths"][f"{API_ROOT}{path}"]["get"]["tags"], [tag])
        self.assertTrue(all(path.startswith(f"{API_ROOT}/") for path in spec["paths"]))
        self.assertEqual(self.client.get("/api/health").status_code, 404)

    def test_saved_profile_controls_ranked_recommendations(self):
        path = "/housing/recommendations?household_id=household-1"
        recommendations = self.get(path)
        self.assertEqual([item["listing"]["id"] for item in recommendations], ["home-1", "home-2"])
        self.assertGreater(recommendations[0]["score"], recommendations[1]["score"])
        self.assertEqual(recommendations[0]["travel_time_source"], "synthetic")

        profile = self.get("/households/household-1")
        del profile["id"]
        self.send("PUT", "/households/household-1", {**profile, "monthly_budget": 18499})
        self.assertEqual(self.get(path), [])
        self.send("PUT", "/households/household-1", {**profile, "monthly_budget": 0}, 422)
        self.get("/households/missing", 403)

        nearby = self.get("/housing?latitude=40.9689&longitude=29.1018&radius_m=200")
        self.assertEqual([item["id"] for item in nearby], ["home-1"])

    def test_role_workflow_persists_and_blocks_duplicate_assignment(self):
        match = self.accept()
        self.assertEqual(self.accept()["id"], match["id"])
        other = self.accept("household-2")
        self.assertEqual(len(self.get("/matches?owner_id=owner-1")), 2)

        self.owner_accept(match["id"])
        self.owner_accept(match["id"])
        self.owner_accept(other["id"], 409)
        jobs = self.get("/carriers/carrier-1/moves")
        self.assertEqual(len(jobs), 1)
        self.assertEqual(jobs[0]["move"]["day"], "2026-12-15")
        self.send("PUT", "/carriers/carrier-1/capacity", {"day": "2026-12-15", "capacity": 0}, 409)
        self.send("PATCH", f"/moves/{match['id']}", {"carrier_id": "carrier-1", "status": "completed"}, 409)
        for status in ("confirmed", "completed"):
            self.send("PATCH", f"/moves/{match['id']}", {"carrier_id": "carrier-1", "status": status})
        self.assertEqual(self.get("/evacuations")[0]["status"], "completed")

        with TestClient(create_app(self.database_url, config=self.config)) as restarted:
            response = restarted.get(f"{API_ROOT}/households/household-1/move-status", headers=self.auth_header("household-1"))
            self.assertEqual(response.json()["plan"]["move"]["status"], "completed")

    def test_missing_capacity_can_be_retried(self):
        self.send("PUT", "/evacuations/household-1", {
            "district": "Kadıköy", "neighborhood": "Rasimpaşa", "deadline": "2026-12-15",
        })
        capacity_path = "/carriers/carrier-1/capacity"
        self.send("PUT", capacity_path, {"day": "2026-12-15", "capacity": 0})
        match = self.accept()
        self.owner_accept(match["id"])
        self.assertIsNone(self.get("/households/household-1/move-status")["plan"])
        self.send("POST", f"/matches/{match['id']}/schedule", expected=409)

        self.send("PUT", capacity_path, {"day": "2026-12-15", "capacity": 1})
        move = self.send("POST", f"/matches/{match['id']}/schedule")
        self.assertEqual(move["day"], "2026-12-15")
        self.assertEqual(self.send("POST", f"/matches/{match['id']}/schedule"), move)

    def test_concurrent_approvals_use_the_last_capacity_only_once(self):
        from concurrent.futures import ThreadPoolExecutor

        home = self.get("/housing?latitude=40.9689&longitude=29.1018&radius_m=200")[0]
        del home["id"]
        duplicate = self.send("POST", "/housing", home, 201)
        first = self.accept()
        second = self.accept("household-2", duplicate["id"])
        for household in ("household-1", "household-2"):
            self.send("PUT", f"/evacuations/{household}", {
                "district": "Kadıköy", "neighborhood": "Rasimpaşa", "deadline": "2026-12-15",
            })
        self.auth_header("owner-1")
        with ThreadPoolExecutor(max_workers=2) as pool:
            decisions = list(pool.map(self.owner_accept, (first["id"], second["id"])))
        self.assertEqual([item["status"] for item in decisions], ["approved", "approved"])
        jobs = self.get("/carriers/carrier-1/moves")
        self.assertEqual(len(jobs), 1)
        slots = self.get("/carriers/carrier-1/capacity?start=2026-12-15&end=2026-12-15")
        self.assertEqual(slots[0]["used"], 1)

    def test_demo_records_can_be_created_and_used(self):
        profile = self.send("POST", "/households", {
            "display_name": "Örnek Hane",
            "household_size": 2,
            "monthly_budget": 30000,
            "current_location": "Fikirtepe",
            "accessibility_needs": ["ground_floor"],
        }, 201)
        record = {
            "household_id": profile["id"],
            "district": "Kadıköy",
            "neighborhood": "Fikirtepe",
            "deadline": "2027-01-13",
        }
        self.send("POST", "/evacuations", record, 201)
        self.send("POST", "/evacuations", record, 409)
        self.assertIn(profile, self.get("/households"))
        self.assertIn(record, [item["evacuation"] for item in self.get("/evacuations")])

        carrier = self.send("POST", "/carriers", {"name": "Örnek Nakliyat"}, 201)
        capacity_path = f"/carriers/{carrier['id']}/capacity"
        saved = self.send("PUT", capacity_path, {"day": "2027-01-10", "capacity": 2, "price": 4800})
        self.assertEqual(self.get(capacity_path), [saved])

        path = f"/housing/recommendations?household_id={profile['id']}"
        self.assertEqual([item["listing"]["id"] for item in self.get(path, actor=profile["id"])], ["home-3"])
        match = self.accept(profile["id"], "home-3")
        self.owner_accept(match["id"])
        plan = self.get(f"/households/{profile['id']}/move-status")["plan"]
        self.assertEqual(plan["move"]["carrier_id"], carrier["id"])

    def test_notifications_are_recipient_scoped_read_and_deleted(self):
        self.assertEqual(self.get("/notifications"), [])
        match = self.accept()
        owner_inbox = self.get("/notifications", actor="owner-1")
        self.assertEqual([item["title"] for item in owner_inbox], ["Yeni konut talebi"])
        self.owner_accept(match["id"])
        self.send("PATCH", f"/moves/{match['id']}", {"carrier_id": "carrier-1", "status": "confirmed"})
        inbox = self.get("/notifications")
        self.assertEqual({item["title"] for item in inbox}, {
            "Konut talebiniz kabul edildi", "Taşınmanız planlandı", "Taşınmanız onaylandı",
        })
        self.assertTrue(all(item["read_at_ms"] is None for item in inbox))
        ids = [item["id"] for item in inbox]
        self.send("POST", "/notifications/read", {"ids": ids}, 204, actor="owner-1")
        self.assertTrue(all(item["read_at_ms"] is None for item in self.get("/notifications")))
        self.send("POST", "/notifications/read", {"ids": ids}, 204, actor="household-1")
        self.assertTrue(all(item["read_at_ms"] for item in self.get("/notifications")))
        self.send("DELETE", f"/notifications/{ids[0]}", expected=204, actor="household-1")
        self.assertNotIn(ids[0], [item["id"] for item in self.get("/notifications")])

    def test_authentication_authorization_and_refresh_rotation(self):
        path = f"{API_ROOT}/auth"
        self.assertEqual(self.client.get(f"{API_ROOT}/households/household-1").status_code, 401)
        login = self.client.post(f"{path}/login", json={"username": "hane", "password": TEST_PASSWORD})
        self.assertEqual(login.status_code, 200)
        self.assertIn("HttpOnly", login.headers["set-cookie"])
        self.assertIn("SameSite=strict", login.headers["set-cookie"])
        cookie_name = "geciciyuva_refresh"
        old_refresh = login.cookies[cookie_name]
        access = {"Authorization": f"Bearer {login.json()['access_token']}"}
        self.assertEqual(self.client.get(f"{API_ROOT}/evacuations", headers=access).status_code, 403)
        rotated = self.client.post(f"{path}/refresh")
        self.assertEqual(rotated.status_code, 200)
        self.assertNotEqual(rotated.cookies[cookie_name], old_refresh)
        with TestClient(create_app(self.database_url, config=self.config)) as replay:
            replay.cookies.set(cookie_name, old_refresh)
            self.assertEqual(replay.post(f"{path}/refresh").status_code, 401)
        self.assertEqual(self.client.post(f"{path}/logout").status_code, 204)
        self.assertEqual(self.client.get(f"{path}/me", headers=access).status_code, 401)

    def test_profile_changes_and_recommendation_limit(self):
        profile = self.send("PUT", "/profiles/me", {
            "display_name": "Mavi Taşıma", "contact_phone": "+90 555 111 22 33",
        }, actor="carrier-1")
        self.assertEqual(self.get("/profiles/me", actor="carrier-1"), profile)
        self.assertIn({"id": "carrier-1", "name": "Mavi Taşıma"}, self.get("/carriers"))
        config = replace(self.config, recommendations_limit=2)
        with TestClient(create_app(self.database_url, config=config)) as limited:
            path = f"{API_ROOT}/housing/recommendations?household_id=household-1"
            headers = self.auth_header("household-1")
            self.assertEqual(limited.get(path, headers=headers).status_code, 200)
            self.assertEqual(limited.get(path, headers=headers).status_code, 200)
            blocked = limited.get(path, headers=headers)
            self.assertEqual(blocked.status_code, 429)
            self.assertGreater(int(blocked.headers["Retry-After"]), 0)

    def test_household_registration_creates_session_and_hashes_password(self):
        password = "  local-new-test-password  "
        request = {
            "username": "Yeni.Hane",
            "password": password,
            "display_name": "Yeni Hane",
            "current_location": "Kozyatağı, Kadıköy",
            "household_size": 2,
            "monthly_budget": 22000,
        }
        route = f"{API_ROOT}/auth/register"
        response = self.client.post(route, json=request)
        self.assertEqual(response.status_code, 201, response.text)
        self.assertIn("HttpOnly", response.headers["set-cookie"])
        session = response.json()
        self.assertEqual(set(session["user"]), {"username", "role", "actor_id"})
        self.assertEqual(session["user"]["role"], "household")
        self.assertEqual(session["user"]["username"], "yeni.hane")
        actor_id = session["user"]["actor_id"]

        with self.client.app.state.open_repository() as repo:
            stored = repo.account_by_username("yeni.hane")
            self.assertTrue(stored.password_hash.startswith("$argon2id$"))
            self.assertTrue(hasher.verify(password, stored.password_hash))
            self.assertFalse(hasattr(repo.get_account(stored.id), "password_hash"))
            self.assertNotIn(stored.password_hash, response.text)
            self.assertEqual(repo.get_household(actor_id).display_name, "Yeni Hane")

        headers = {"Authorization": f"Bearer {session['access_token']}"}
        profile = self.client.get(f"{API_ROOT}/households/{actor_id}", headers=headers)
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.json()["monthly_budget"], 22000)
        self.assertEqual(self.client.get(f"{API_ROOT}/households/household-1", headers=headers).status_code, 403)
        self.assertEqual(self.client.post(f"{API_ROOT}/auth/logout").status_code, 204)
        login = self.client.post(f"{API_ROOT}/auth/login", json={"username": "YENI.HANE", "password": password})
        self.assertEqual(login.status_code, 200)
        self.assertEqual(login.json()["user"]["actor_id"], actor_id)

    def test_registration_rejects_duplicate_and_never_echoes_credentials(self):
        request = {
            "username": "HANE",
            "password": "test-only-registration-password",
            "display_name": "Test Hane",
            "current_location": "Fikirtepe",
            "household_size": 2,
            "monthly_budget": 20000,
        }
        route = f"{API_ROOT}/auth/register"
        duplicate = self.client.post(route, json=request)
        self.assertEqual(duplicate.status_code, 409)

        invalid = self.client.post(route, json={**request, "username": "valid-hane", "role": "owner"})
        self.assertEqual(invalid.status_code, 422)
        self.assertNotIn(request["password"], invalid.text)

        short_password = "private-short"
        invalid_password = self.client.post(route, json={**request, "password": short_password[:10]})
        self.assertEqual(invalid_password.status_code, 422)
        self.assertNotIn(short_password[:10], invalid_password.text)
        self.assertEqual(len(self.get("/households")), 3)
