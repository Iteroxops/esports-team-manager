import random
import tempfile
import unittest
from pathlib import Path

from esports_manager.data import TACTICS, generate_opponent_team
from esports_manager.engine import (
    build_tournament_bracket,
    calculate_team_power,
    create_new_game,
    perform_weekly_action,
    set_tactic,
    settle_tournament_outcome,
    sign_free_agent,
    simulate_match,
)
from esports_manager.storage import load_game, save_game


class TestEsportsManagerEngine(unittest.TestCase):
    def setUp(self) -> None:
        self.rng = random.Random(42)
        self.state = create_new_game("Pixel Raiders", "PXR", rng=self.rng)

    def test_create_new_game(self) -> None:
        self.assertEqual(self.state.team.name, "Pixel Raiders")
        self.assertEqual(self.state.team.tag, "PXR")
        self.assertEqual(len(self.state.team.roster), 5)
        self.assertEqual(len(self.state.free_agents), 6)
        self.assertEqual(self.state.current_tier, 1)

    def test_tactic_counter_bonus(self) -> None:
        set_tactic(self.state, "aggressive")
        power_vs_macro, note_win = calculate_team_power(self.state.team, "macro")
        power_vs_def, note_lose = calculate_team_power(self.state.team, "defensive")
        self.assertGreater(power_vs_macro, power_vs_def)
        self.assertIn("countered", note_win)
        self.assertIn("countered", note_lose)

    def test_weekly_actions_advance_week(self) -> None:
        start_week = self.state.week
        ok, msg = perform_weekly_action(self.state, "scrims", rng=self.rng)
        self.assertTrue(ok)
        self.assertIn("Scrims", msg)
        self.assertEqual(self.state.week, start_week + 1)

    def test_sign_free_agent_replaces_player(self) -> None:
        self.state.budget = 50000
        old_handle = self.state.team.roster[0].handle
        new_handle = self.state.free_agents[0].handle
        ok, _ = sign_free_agent(self.state, agent_index=0, replace_index=0)
        self.assertTrue(ok)
        self.assertEqual(self.state.team.roster[0].handle, new_handle)
        self.assertNotEqual(old_handle, new_handle)

    def test_simulate_match_produces_valid_score(self) -> None:
        opp = generate_opponent_team(tier=1, rng=self.rng)
        res = simulate_match(self.state.team, opp, rng=self.rng)
        self.assertTrue(res.player_score == 13 or res.opponent_score == 13)
        self.assertEqual(res.won, res.player_score > res.opponent_score)
        self.assertIn(res.mvp_handle, [p.handle for p in self.state.team.roster])
        self.assertGreater(len(res.highlights), 0)

    def test_tournament_win_unlocks_next_tier(self) -> None:
        bracket = build_tournament_bracket(tier=1, rng=self.rng)
        self.assertEqual(len(bracket), 3)
        msg = settle_tournament_outcome(self.state, tier=1, rounds_won=3)
        self.assertIn("UNLOCKED NEXT TIER", msg)
        self.assertEqual(self.state.current_tier, 2)
        self.assertEqual(self.state.highest_tier_won, 1)

    def test_save_and_load_roundtrip(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            save_path = Path(tmp) / "test_save.json"
            save_game(self.state, save_path)
            loaded = load_game(save_path)
            self.assertIsNotNone(loaded)
            assert loaded is not None
            self.assertEqual(loaded.team.name, self.state.team.name)
            self.assertEqual(len(loaded.team.roster), 5)
            self.assertEqual(loaded.budget, self.state.budget)


if __name__ == "__main__":
    unittest.main()
