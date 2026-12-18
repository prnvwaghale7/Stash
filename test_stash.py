import unittest, tempfile
from pathlib import Path
from unittest.mock import patch
from app import app
from preview import preview


class StashTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        app.config.update(TESTING=True, DATABASE=Path(temp.name) / "test.db")
        self.a = app.test_client()
        self.b = app.test_client()
        self.register(self.a, "Alice")
        self.folder = self.library(self.a)["folders"][0]["id"]

    def post(self, client, route, **body):
        return client.post("/api/" + route, json=body, headers={"X-Stash": "1"})

    def register(self, client, name):
        self.assertEqual(
            self.post(
                client, "register", username=name, password="test-passphrase"
            ).status_code,
            200,
        )

    def library(self, client):
        return client.get("/api/library").get_json()

    def add(self, client, url="https://example.com"):
        return self.post(
            client, "links", action="save", folder=self.folder, url=url, title="Trip"
        )

    def test_personal(self):
        self.register(self.b, "Bob")
        lid = self.add(self.a).json["items"][0]["id"]
        self.assertEqual(self.post(self.b, "personal", id=lid, action="pin").status_code, 403)
        self.post(self.a, "folders", action="share", id=self.folder, username="Bob")
        self.post(self.b, "personal", id=lid, action="note", note="My idea", revisit="2027-01-01")
        self.post(self.b, "personal", id=lid, action="pin")
        bob = self.library(self.b)["items"][0]
        alice = self.library(self.a)["items"][0]
        self.assertEqual((bob["pinned"], bob["note"], bob["revisit"]), (1, "My idea", "2027-01-01"))
        self.assertEqual((alice["pinned"], alice["note"], alice["revisit"]), (0, "", ""))
        self.assertEqual(self.post(self.b, "personal", id=lid, action="note", revisit="bad").status_code, 400)

    def test_auth(self):
        self.assertEqual(self.b.get("/api/library").status_code, 401)
        self.assertEqual(
            self.post(
                self.b, "register", username="alice", password="test-passphrase"
            ).status_code,
            409,
        )
        self.assertEqual(
            self.post(
                self.b, "login", username="Alice", password="bad-password"
            ).status_code,
            401,
        )
        self.post(self.a, "logout")
        self.assertEqual(self.a.get("/api/library").status_code, 401)

    def test_changes(self):
        item = self.add(self.a).json["items"][0]
        self.assertEqual(self.add(self.a).status_code, 409)
        self.assertEqual(
            self.post(self.a, "folders", action="delete", id=self.folder).status_code,
            400,
        )
        self.post(self.a, "links", action="favorite", id=item["id"])
        self.assertEqual(self.library(self.a)["items"][0]["fav"], 1)
        self.post(self.a, "links", action="delete", id=item["id"])
        self.assertFalse(self.library(self.a)["items"])

    def test_shared(self):
        self.register(self.b, "Bob")
        lid = self.add(self.a).json["items"][0]["id"]
        self.assertEqual(self.add(self.b).status_code, 403)
        self.assertFalse(self.library(self.b)["items"])
        self.post(self.a, "folders", action="share", id=self.folder, username="Bob")
        self.assertEqual(self.library(self.b)["items"][0]["id"], lid)
        self.assertEqual(
            self.post(self.b, "links", action="delete", id=lid).status_code, 403
        )
        self.post(self.b, "links", action="favorite", id=lid)
        self.assertFalse(self.library(self.a)["items"][0]["fav"])
        self.assertEqual(self.add(self.b, "https://example.org").status_code, 200)
        self.post(self.a, "folders", action="revoke", id=self.folder, username="Bob")
        self.assertFalse(self.library(self.b)["items"])
        self.assertEqual(len(self.library(self.a)["items"]), 2)

    def test_validation(self):
        self.assertEqual(self.add(self.a, "javascript:alert(1)").status_code, 400)
        self.assertEqual(self.a.post("/api/logout", json={}).status_code, 403)
        self.assertEqual(preview("https://127.0.0.1/")["title"], "")

    def test_learning(self):
        self.add(self.a, "https://example.com/ladakh")
        self.assertEqual(
            self.post(self.a, "suggest", text="ladakh").json["folder"], self.folder
        )

    def test_metadata(self):
        with patch(
            "preview.fetch",
            side_effect=[
                (
                    "https://example.org",
                    "text/html",
                    b'<title>Test</title><meta property="og:image" content="/abc.jpg">',
                ),
                ("https://example.org/abc.jpg", "image/jpeg", b"abc"),
            ],
        ):
            result = preview("https://example.org")
            self.assertEqual(result["title"], "Test")
            self.assertTrue(result["cover"].startswith("data:image/jpeg;"))


if __name__ == "__main__":
    unittest.main()
