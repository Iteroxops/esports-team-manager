import json
import random
import tempfile
import threading
import unittest
import urllib.request
from pathlib import Path

from esports_manager.engine import (
    buyout_rival_player,
    create_new_game,
    get_league_standings,
    hire_staff,
    launch_division,
    perform_weekly_action,
    play_league_matchday,
    play_next_tournament_match,
    promote_academy_player,
    renew_contract,
    scout_youth,
    set_tactic,
    sign_free_agent,
    start_tournament,
    switch_division,
)
from esports_manager.storage import load_game, save_game
from esports_manager.web_server import create_server


class TestEsportsManagerV2(unittest.TestCase):
    def setUp(self) -> None:
        self.rng = random.Random(42)
        self.state = create_new_game("Nova Syndicate", "NVS", starting_title="strikezone", rng=self.rng)

    def test_multi_title_launch_and_switch(self) -> None:
        self.state.budget = 20000
        self.state.reputation = 50
        ok, _ = launch_division(self.state, "aether_arena", rng=self.rng)
        self.assertTrue(ok)
        self.assertIn("aether_arena", self.state.divisions)
        self.assertEqual(self.state.active_title, "aether_arena")
        ok2, _ = switch_division(self.state, "strikezone")
        self.assertTrue(ok2)
        self.assertEqual(self.state.active_title, "strikezone")

    def test_contracts_academy_staff_and_buyout(self) -> None:
        self.state.budget = 50000
        div = self.state.current_division

        # Renew contract
        p = div.roster[0]
        old_weeks = p.contract_weeks
        ok, _ = renew_contract(self.state, p.id)
        self.assertTrue(ok)
        self.assertEqual(p.contract_weeks, old_weeks + 16)

        # Scout youth & promote
        ok, _ = scout_youth(self.state, rng=self.rng)
        self.assertTrue(ok)
        prospect_id = div.academy[-1].id
        ok, _ = promote_academy_player(self.state, prospect_id)
        self.assertTrue(ok)
        self.assertTrue(any(x.id == prospect_id for x in div.roster))

        # Hire staff
        cand_id = div.staff_market[0].id
        ok, _ = hire_staff(self.state, cand_id)
        self.assertTrue(ok)
        self.assertEqual(len(div.staff), 1)

        # Buyout rival player
        rival = div.rivals[0]
        target_id = rival.roster[0].id
        ok, _ = buyout_rival_player(self.state, rival.id, target_id, rng=self.rng)
        self.assertTrue(ok)
        self.assertTrue(any(x.id == target_id for x in div.roster))

    def test_persistent_league_and_tournament_bracket(self) -> None:
        standings = get_league_standings(self.state)
        self.assertEqual(len(standings), 8)

        ok, _, res = play_league_matchday(self.state, rng=self.rng)
        self.assertTrue(ok)
        self.assertIsNotNone(res)
        self.assertEqual(self.state.current_division.season_matchday, 1)

        ok, _ = start_tournament(self.state, tier=1, rng=self.rng)
        self.assertTrue(ok)
        self.assertIsNotNone(self.state.current_division.active_tournament)
        ok, _, tres = play_next_tournament_match(self.state, rng=self.rng)
        self.assertTrue(ok)
        self.assertIsNotNone(tres)

    def test_weekly_actions_and_save_load(self) -> None:
        ok, _ = set_tactic(self.state, "aggressive")
        self.assertTrue(ok)
        ok, _ = perform_weekly_action(self.state, "scrims", rng=self.rng)
        self.assertTrue(ok)
        self.assertEqual(self.state.week, 2)

        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "save.json"
            save_game(self.state, p)
            loaded = load_game(p)
            self.assertIsNotNone(loaded)
            assert loaded is not None
            self.assertEqual(loaded.org_name, "Nova Syndicate")
            self.assertEqual(len(loaded.current_division.rivals), 7)

    def test_web_api_server_end_to_end(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            save_path = Path(tmp) / "web_save.json"
            server = create_server(host="127.0.0.1", port=0, save_path=save_path)
            port = server.server_address[1]
            t = threading.Thread(target=server.serve_forever, daemon=True)
            t.start()
            try:
                base = f"http://127.0.0.1:{port}"
                # Create new game via POST
                req = urllib.request.Request(
                    f"{base}/api/new_game",
                    data=json.dumps({"org_name": "Web Titans", "org_tag": "WBT", "starting_title": "apex_circuit"}).encode(),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req) as resp:
                    data = json.loads(resp.read().decode())
                self.assertTrue(data["ok"])
                self.assertEqual(data["state"]["org_name"], "Web Titans")
                self.assertEqual(data["state"]["active_title"], "apex_circuit")

                # Play league matchday via /api/action
                req2 = urllib.request.Request(
                    f"{base}/api/action",
                    data=json.dumps({"action": "play_league_matchday"}).encode(),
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
