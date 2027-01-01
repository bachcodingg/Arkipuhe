"""python -m unittest server/test_main.py, run from the repo. Uses a stand-in for the model."""
import os
import sys
import time
import unittest
from pathlib import Path

os.environ["KAISTA_SECRET"] = "only for these tests"
sys.path.insert(0, str(Path(__file__).parent))
import main  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

main.model = lambda sound: [("moi", 0.9)] if len(sound) else []
client = TestClient(main.app)
second = b"\0\0" * main.RATE


def post(body=second, ticket=None):
    return client.post("/recognise", content=body, headers={"Authorization": f"Bearer {ticket if ticket is not None else main.new_ticket()}"})


class Server(unittest.TestCase):
    def test_recognises(self):
        self.assertEqual(post().json()["words"], [{"text": "moi", "sure": 0.9}])

    def test_refuses_bad_tickets(self):
        good = main.new_ticket()
        later = str(int(good.split(".")[0]) + 999) + "." + good.split(".")[1]
        for ticket in ("", "x", ".", good[:-1] + ("A" if good[-1] != "A" else "B"), later, main.new_ticket(time.time() - 601)):
            self.assertEqual(post(ticket=ticket).status_code, 401, ticket)

    def test_refuses_bad_sound(self):
        self.assertEqual(post(b"\0" * 100).status_code, 422)
        self.assertEqual(post(second + b"\0").status_code, 422)
        self.assertEqual(post(second * 16).status_code, 413)


if __name__ == "__main__":
    unittest.main()
