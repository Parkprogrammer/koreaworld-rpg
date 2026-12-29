"""Persistence, privacy, attribution and sampling at the shared-world boundary."""
from contextlib import closing
import datetime as dt
from pathlib import Path
import sqlite3
import tempfile
import unittest
from unittest.mock import Mock, patch

from nationsim import backbone
from nationsim.macro_bridge import MacroCoupler
from nationsim.plans import ACT_NAMES
from nationsim.shared_world import DAY, HORIZON, MAX_PER_SLOT, SLOT_S, SharedWorld

MIDNIGHT = dt.datetime(2026, 1, 4, 15, tzinfo=dt.timezone.utc).timestamp() * 1000
HOME = {name: 100 if name == "home" else 0 for name in ACT_NAMES}


class TestSharedWorld(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.TemporaryDirectory()
        self.addCleanup(self.root.cleanup)
        self.path = Path(self.root.name)
        self.world = SharedWorld(self.path, {"seed": 42}, now_ms=MIDNIGHT)
        self.addCleanup(self.world.close)
        self.event = dict(id="b" * 32, kind="meal", area="대전", base=0)

    def message(self, *events):
        return {"v": 1, "instance": self.world.instance, "events": list(events)}

    def test_clock_and_committed_inbox_survive_shutdown(self):
        w = self.world
        self.assertEqual(w.clock.now().hour, 0)
        self.assertEqual(w.clock.weekday0, 0)
        self.assertEqual(w.snapshot()["date0"], "2026-01-05")
        with patch("time.monotonic", side_effect=[50, 52]), patch("time.time", return_value=0):
            self.assertEqual(w.start_clock().now().game_s, 2)
        msg = self.message(self.event)
        w.advance(123.456)
        self.assertEqual(w.receive(msg)["ack"], [self.event["id"]])
        self.assertEqual(w.snapshot()["areas"], {})
        w.close()
        with closing(SharedWorld(self.path, {"seed": 42}, now_ms=MIDNIGHT + 90 * 86400000)) as same:
            self.assertEqual(same.clock.now().game_s, 123.456)
            self.assertEqual(same.instance, w.instance)
            self.assertEqual(same.receive(msg)["ack"], [self.event["id"]])
            self.assertTrue(same.advance(SLOT_S, HOME))
            self.assertEqual(same.snapshot()["areas"], {"대전": {"meal": 4}})
            self.assertFalse(same.advance(0))
            self.assertEqual(same.snapshot()["rev"], 1)
            self.assertTrue(same.advance((1 + 7 * DAY) * SLOT_S, HOME))
            self.assertEqual(same.snapshot()["areas"], {})
            self.assertEqual(same.window["samples"], 1, "a missing tick never fills the gap")
            same.advance((HORIZON + 2) * SLOT_S)
            self.assertEqual(same.receive(msg)["refused"], {self.event["id"]: "expired"})
            self.assertEqual(same.snapshot()["areas"], {})

    def test_no_other_world_and_no_unknown_fields(self):
        w = self.world
        for bad in ({"base": True}, {"kind": "money"}, {"area": "not-a-region"}, {"kind": []},
                    {"id": 1}, {"note": "private"}, {"actor": "private"}, {"base": -1}):
            self.assertFalse(w.receive(self.message(self.event, dict(self.event, **bad)))["ok"])
        self.assertFalse(w.receive(self.message(self.event, self.event))["ok"])
        self.assertFalse(w.receive(self.message(*[dict(self.event, id=f"{i:032x}") for i in range(9)]))["ok"])
        for override in ({"v": 2}, {"v": True}, {"instance": "a" * 32}, {"actor": "private"}):
            self.assertFalse(w.receive({**self.message(self.event), **override})["ok"])
        future = dict(self.event, base=1)
        self.assertEqual(w.receive(self.message(future))["refused"], {future["id"]: "future"})
        w.advance(SLOT_S)
        self.assertEqual(w.snapshot()["areas"], {})
        with self.assertRaises(sqlite3.OperationalError):
            SharedWorld(self.path, {"seed": 42})
        w.close()
        with self.assertRaises(ValueError):
            SharedWorld(self.path, {"seed": 43})
        with self.assertRaises(ValueError):
            backbone.resolve_config(backbone.build_args(["--state-dir", str(self.path)]))
        with sqlite3.connect(self.path / "community.sqlite3") as db:
            db.execute("PRAGMA user_version=99")
        db.close()
        with self.assertRaises(ValueError):
            SharedWorld(self.path, {"seed": 42})
        with closing(sqlite3.connect(self.path / "community.sqlite3")) as db:
            self.assertEqual(db.execute("PRAGMA user_version").fetchone()[0], 99)

    def test_capacity_defers_instead_of_dropping_and_retry_is_free(self):
        w = self.world
        for i in range(0, MAX_PER_SLOT, 8):
            batch = [dict(self.event, id=f"{j:032x}") for j in range(i, i + 8)]
            self.assertEqual(len(w.receive(self.message(*batch))["ack"]), len(batch))
        res = w.receive(self.message(batch[0], self.event))
        self.assertEqual(res["ack"], [batch[0]["id"]])
        self.assertEqual(res["refused"], {})
        w.advance(SLOT_S)
        self.assertEqual(w.receive(self.message(self.event))["ack"], [self.event["id"]])

    def test_policy_receives_served_window_instead_of_midnight(self):
        w = self.world
        # One 15 minute slot of activity and one home slot. Excess polls
        # during the latter cannot change the weight of either.
        w.advance(SLOT_S, dict(HOME, home=25, transit=10, leisure=65))
        w.advance(SLOT_S + 1, HOME)
        w.advance(2 * SLOT_S, HOME)
        expected = w.window
        self.assertEqual(expected["samples"], 2)
        w.close()
        with closing(SharedWorld(self.path, {"seed": 42})) as resumed:
            self.assertEqual(resumed.window, expected)
            client = Mock()
            client.get_directives.return_value = {}
            client.get_state.return_value = {}
            client.get_news.return_value = []
            sync = MacroCoupler(client)
            frame = {"v": 1, "instance": resumed.instance, "rev": 7 * DAY}
            snapshot = {"clock": {"day": 7, "hour": 0}, "activities": HOME,
                        "community": {**frame, "areas": {"서울": {"walk": 50}}}, "activityWindow": resumed.window}
            client.post_micro.return_value = {"ok": True, "served": frame}
            self.assertTrue(sync.sync_step(snapshot, force=True)["ok"])
            sent = client.post_micro.call_args.args[0]
            self.assertEqual(sent["activities"]["leisure"], 0.325)
            self.assertEqual(sent["avgCongestion"], 0.15)
            self.assertEqual(sent["served"], frame)
            self.assertNotIn("areas", sent)
            client.post_micro.return_value = {"ok": False}
            self.assertFalse(sync.sync_step(snapshot, force=True)["ok"])
            self.assertEqual(client.get_directives.call_count, 1)
            del snapshot["community"]
            del snapshot["activityWindow"]
            sync.sync_step(snapshot, force=True)
            self.assertEqual(client.post_micro.call_args.args[0]["activities"]["leisure"], 0)


if __name__ == "__main__":
    unittest.main()
