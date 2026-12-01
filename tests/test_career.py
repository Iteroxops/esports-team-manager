import json
import random
import tempfile
import threading
import unittest
import urllib.request
from pathlib import Path

from esports_manager.pro_career import (
    add_friend,
    create_pro_career,
    load_pro_career,
    play_career_cup_match,
    play_practice_match,
    play_team_matchday,
    practice_grow,
    save_pro_career,
    scout_lfg_players,
    start_career_cup,
    start_team_from_stack,
    watch_live_event,
)
from esports_manager.web_server import create_server


class TestProCareerFPS(unittest.TestCase):
    def setUp(self) -> None:
        self.rng = random.Random(101)
        self.career = create_pro_career("Kairo", role="Entry", trait="aim_demon", rng=self.rng)

    def test_solo_start_practice_and_growth(self) -> None:
        self.assertEqual(self.career.player.age, 18)
        self.assertEqual(self.career.stage, "solo")
        old_aim = self.career.player.aim

        ok, _ = practice_grow(self.career, "aim_drill", rng=self.rng)
        self.assertTrue(ok)
        self.assertGreater(self.career.player.aim, old_aim)

        ok2, _, match = play_practice_match(self.career, use_stack=False, rng=self.rng)
        self.assertTrue(ok2)
        self.assertIsNotNone(match)
        self.assertEqual(self.career.player.matches_played, 1)

    def test_watch_live_event_as_fan(self) -> None:
        ev = self.career.live_events[0]
        old_sense = self.career.player.sense
        ok, _, result = watch_live_event(self.career, ev["id"], attend_lan=True, pick_side="a", rng=self.rng)
        self.assertTrue(ok)
        self.assertIsNotNone(result)
        assert result is not None
        self.assertGreater(len(result["rounds"]), 12)
        self.assertGreater(self.career.player.sense, old_sense)
        self.assertEqual(self.career.events_watched, 1)

    def test_find_friends_start_team_and_play_circuit(self) -> None:
        # Recruit 4 friends into 5-stack
        ok_lfg, _ = scout_lfg_players(self.career, rng=self.rng)
        self.assertTrue(ok_lfg)
        for p in list(self.career.recent_players[:4]):
            ok_add, _ = add_friend(self.career, p.id)
            self.assertTrue(ok_add)
        self.assertEqual(len(self.career.stack), 4)

        # Play a 5-stack practice match
        ok_stk, _, m = play_practice_match(self.career, use_stack=True, rng=self.rng)
        self.assertTrue(ok_stk)
        self.assertIsNotNone(m)

        # Start team
        ok_team, _ = start_team_from_stack(self.career, "Shibuya Five", "SH5", rng=self.rng)
        self.assertTrue(ok_team)
        self.assertEqual(self.career.stage, "team")
        self.assertIsNotNone(self.career.team)

        # Play team league matchday & enter cup
        self.career.player.stamina = 100
        ok_md, _, md_res = play_team_matchday(self.career, rng=self.rng)
        self.assertTrue(ok_md)
        self.assertIsNotNone(md_res)

        ok_cup, _ = start_career_cup(self.career, tier=1, rng=self.rng)
        self.assertTrue(ok_cup)
        ok_cm, _, cup_res = play_career_cup_match(self.career, rng=self.rng)
        self.assertTrue(ok_cm)
        self.assertIsNotNone(cup_res)

        # Save & load roundtrip
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "career.json"
            save_pro_career(self.career, p)
            loaded = load_pro_career(p)
            self.assertIsNotNone(loaded)
            assert loaded is not None
            self.assertEqual(loaded.player.handle, "Kairo")
            self.assertEqual(loaded.stage, "team")

    def test_career_web_api_end_to_end(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            save_path = Path(tmp) / "save.json"
            server = create_server(host="127.0.0.1", port=0, save_path=save_path)
            port = server.server_address[1]
            t = threading.Thread(target=server.serve_forever, daemon=True)
            t.start()
            try:
                base = f"http://127.0.0.1:{port}"
                req = urllib.request.Request(
                    f"{base}/api/career/new",
                    data=json.dumps({"handle": "Sora", "role": "AWPer", "trait": "tactical_mind"}).encode(),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req) as resp:
                    data = json.loads(resp.read().decode())
                self.assertTrue(data["ok"])
                self.assertEqual(data["career"]["player"]["handle"], "Sora")
                self.assertEqual(data["career"]["player"]["age"], 18)

                req2 = urllib.request.Request(
                    f"{base}/api/career/action",
                    data=json.dumps({"action": "play_practice", "use_stack": False}).encode(),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req2) as resp2:
                    data2 = json.loads(resp2.read().decode())
                self.assertTrue(data2["ok"])
                self.assertIsNotNone(data2["match"])
            finally:
                server.shutdown()
                server.server_close()


if __name__ == "__main__":
    unittest.main()
