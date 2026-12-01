from __future__ import annotations

from .data import TACTICS, TOURNAMENT_TIERS
from .engine import (
    build_tournament_bracket,
    create_new_game,
    perform_weekly_action,
    refresh_market,
    set_tactic,
    settle_tournament_outcome,
    sign_free_agent,
    simulate_match,
)
from .models import GameState, Player
from .storage import DEFAULT_SAVE_PATH, load_game, save_game


LINE = "=" * 72
SUBLINE = "-" * 72


def _bar(value: int, width: int = 10) -> str:
    filled = round((max(0, min(100, value)) / 100) * width)
    return "#" * filled + "-" * (width - filled)


def _prompt(label: str) -> str:
    try:
        return input(label).strip()
    except (EOFError, KeyboardInterrupt):
        print("\nExiting game.")
        raise SystemExit(0)


def _print_roster(players: list[Player], numbered: bool = False) -> None:
    header = (
        f"{'#  ' if numbered else ''}"
        f"{'Handle':<11} {'Role':<8} {'OVR':>3}  {'MECH':>4} {'SENS':>4} {'TEAM':>4}  "
        f"{'STAM':>4} {'MOR':>3}  {'Salary/wk':>9}"
    )
    print(header)
    print(SUBLINE)
    for idx, p in enumerate(players, start=1):
        prefix = f"{idx:<3}" if numbered else ""
        print(
            f"{prefix}{p.handle:<11} {p.role:<8} {p.overall:>3}  "
            f"{p.mechanics:>4} {p.game_sense:>4} {p.teamwork:>4}  "
            f"{p.stamina:>3}% {p.morale:>3}  ${p.salary:>8,}"
        )


def _print_header(state: GameState) -> None:
    t = state.team
    tier_spec = TOURNAMENT_TIERS[state.current_tier]
    tactic = TACTICS[t.tactic_key]
    print(f"\n{LINE}")
    print(f"  {t.name} [{t.tag}]  |  Week {state.week}  |  Record: {state.wins}W - {state.losses}L")
    print(
        f"  Budget: ${state.budget:,}  |  Payroll: ${t.weekly_payroll:,}/wk  |  "
        f"Rep: {state.reputation}"
    )
    print(
        f"  Team OVR: {t.average_overall}  |  Chem: [{_bar(t.chemistry)}] {t.chemistry}%  |  "
        f"Tactic: {tactic.name}"
    )
    print(f"  Current Tier: T{tier_spec.tier} {tier_spec.name}")
    print(LINE)


def _menu_roster(state: GameState) -> None:
    while True:
        print(f"\n--- ROSTER & TRANSFER MARKET (Budget: ${state.budget:,}) ---")
        print("\nActive Roster:")
        _print_roster(state.team.roster, numbered=True)

        print("\nFree Agents Available:")
        print(
            f"{'#  '}{'Handle':<11} {'Role':<8} {'OVR':>3}  "
            f"{'MECH':>4} {'SENS':>4} {'TEAM':>4}  {'Fee':>8} {'Salary':>8}"
        )
        print(SUBLINE)
        for idx, p in enumerate(state.free_agents, start=1):
            print(
                f"{idx:<3}{p.handle:<11} {p.role:<8} {p.overall:>3}  "
                f"{p.mechanics:>4} {p.game_sense:>4} {p.teamwork:>4}  "
                f"${p.signing_fee:>7,} ${p.salary:>7,}"
            )

        print("\n[1] Sign a Free Agent   [2] Scout New Market ($200)   [0] Back")
        choice = _prompt("> ")
        if choice == "0":
            return
        elif choice == "2":
            _, msg = refresh_market(state)
            print(f"\n>> {msg}")
        elif choice == "1":
            if not state.free_agents:
                print("\n>> No free agents available. Try scouting a new market.")
                continue
            raw_a = _prompt("Free agent # to sign: ")
            if not raw_a.isdigit():
                print(">> Enter a valid number.")
                continue
            a_idx = int(raw_a) - 1
            r_idx = None
            if len(state.team.roster) >= 5:
                raw_r = _prompt("Active roster # to replace: ")
                if not raw_r.isdigit():
                    print(">> Enter a valid number.")
                    continue
                r_idx = int(raw_r) - 1
            _, msg = sign_free_agent(state, a_idx, r_idx)
            print(f"\n>> {msg}")


def _menu_tactics(state: GameState) -> None:
    print("\n--- TACTICS & PLAYBOOK ---")
    keys = list(TACTICS.keys())
    for idx, key in enumerate(keys, start=1):
        tac = TACTICS[key]
        active = " [ACTIVE]" if state.team.tactic_key == key else ""
        counter_info = (
            f"Beats: {TACTICS[tac.counters].name} | Weak to: {TACTICS[tac.countered_by].name}"
            if tac.counters
            else "No hard counters"
        )
        print(f"[{idx}] {tac.name}{active}")
        print(f"    {tac.description}")
        print(f"    {counter_info} | Match stamina drain: -{tac.stamina_cost}")
    print("[0] Back")

    choice = _prompt("> ")
    if choice.isdigit() and 1 <= int(choice) <= len(keys):
        _, msg = set_tactic(state, keys[int(choice) - 1])
        print(f"\n>> {msg}")


def _menu_weekly_action(state: GameState) -> None:
    print("\n--- WEEKLY SCHEDULE (Advances 1 Week) ---")
    print("[1] Mechanics Bootcamp ($300)  - +Mechanics, -14 Stamina")
    print("[2] VOD Review & Macro ($250)  - +Game Sense, -10 Stamina")
    print("[3] Team Scrims ($200)         - +Teamwork, +Chemistry, -12 Stamina")
    print("[4] Rest & Recovery (Free)     - +28 Stamina, +8 Morale")
    print("[5] Sponsor Stream (Free)      - +Cash & +Reputation, -6 Stamina")
    print("[0] Back")

    mapping = {"1": "mechanics", "2": "strategy", "3": "scrims", "4": "rest", "5": "sponsor"}
    choice = _prompt("> ")
    if choice in mapping:
        _, msg = perform_weekly_action(state, mapping[choice])
        print(f"\n>> {msg}")


def _menu_tournament(state: GameState) -> None:
    print("\n--- COMPETITIVE CIRCUIT ---")
    for tier_num, spec in TOURNAMENT_TIERS.items():
        unlocked = tier_num <= state.current_tier
        status = "OPEN" if unlocked else "LOCKED"
        won_tag = " [WON]" if tier_num <= state.highest_tier_won else ""
        print(
            f"[{tier_num}] T{tier_num} {spec.name}{won_tag} ({status}) — "
            f"Entry: ${spec.entry_fee:,} | Prize: ${spec.prize_pool:,} | "
            f"Opp OVR: {spec.opponent_rating_range[0]}-{spec.opponent_rating_range[1]}"
        )
        print(f"    {spec.subtitle}")
    print("[0] Back")

    choice = _prompt("Select tournament tier > ")
    if not choice.isdigit() or int(choice) not in TOURNAMENT_TIERS:
        return
    tier = int(choice)
    if tier > state.current_tier:
        print("\n>> That tier is locked! Win your current tier first.")
        return

    spec = TOURNAMENT_TIERS[tier]
    if state.budget < spec.entry_fee:
        print(f"\n>> Need ${spec.entry_fee:,} for entry fee (you have ${state.budget:,}).")
        return

    state.budget -= spec.entry_fee
    bracket = build_tournament_bracket(tier)
    print(f"\n{LINE}")
    print(f"  ENTERING: {spec.name} (Entry fee -${spec.entry_fee:,})")
    print(LINE)

    rounds_won = 0
    for round_name, opponent in bracket:
        opp_tac = TACTICS[opponent.tactic_key]
        print(f"\n>>> {round_name}: {state.team.name} [{state.team.tag}] vs {opponent.name} [{opponent.tag}]")
        print(
            f"    Scout Report: Opponent OVR {opponent.average_overall} | "
            f"Likely Tactic: {opp_tac.name}"
        )
        print(f"    Your Tactic:  {TACTICS[state.team.tactic_key].name}")
        swap = _prompt("Press Enter to play match, or type 't' to adjust tactic: ").lower()
        if swap == "t":
            _menu_tactics(state)

        result = simulate_match(state.team, opponent)
        if result.won:
            state.wins += 1
            rounds_won += 1
        else:
            state.losses += 1

        print(f"\n{SUBLINE}")
        print(
            f"  FINAL SCORE: {state.team.tag} {result.player_score} - "
            f"{result.opponent_score} {result.opponent_tag}  "
            f"({'VICTORY' if result.won else 'DEFEAT'})"
        )
        print(f"  {result.tactical_note}")
        print(f"  Match MVP: {result.mvp_handle}")
        print("  Highlights:")
        for line in result.highlights:
            print(f"   - {line}")
        print(SUBLINE)

        if not result.won:
            break

    outcome_msg = settle_tournament_outcome(state, tier, rounds_won)
    print(f"\n*** {outcome_msg} ***")


def _menu_history(state: GameState) -> None:
    print("\n--- TROPHY CABINET & LOG ---")
    if state.championships:
        print("Championships:")
        for c in state.championships:
            print(f"  * {c}")
    else:
        print("Championships: None yet.")

    print("\nRecent History:")
    for entry in state.history[-10:]:
        print(f"  - {entry}")


def run_cli() -> None:
    print(LINE)
    print("           ESPORTS TEAM MANAGER  (v0.1.0)")
    print("    Climb from Local LANs to the International Masters")
    print(LINE)

    state: GameState | None = None
    if DEFAULT_SAVE_PATH.exists():
        print("[1] Continue Saved Career")
        print("[2] Start New Career")
        choice = _prompt("> ")
        if choice == "1":
            state = load_game()
            if state:
                print(f"\n>> Loaded {state.team.name} [{state.team.tag}] (Week {state.week}).")

    if state is None:
        print("\nCreate your esports organization:")
        name = _prompt("Team Name (e.g. Pixel Raiders): ")
        tag = _prompt("Team Tag (2-4 letters, e.g. PXR): ")
        state = create_new_game(name, tag)
        print(f"\n>> Welcome, Manager of {state.team.name} [{state.team.tag}]!")

    while True:
        _print_header(state)
        print("[1] Roster & Transfer Market")
        print("[2] Tactics & Playbook")
        print("[3] Weekly Training / Rest / Sponsor")
        print("[4] Enter Tournament")
        print("[5] Trophies & History")
        print("[6] Save Game")
        print("[0] Save & Quit")

        choice = _prompt("> ")
        if choice == "1":
            _menu_roster(state)
        elif choice == "2":
            _menu_tactics(state)
        elif choice == "3":
            _menu_weekly_action(state)
        elif choice == "4":
            _menu_tournament(state)
        elif choice == "5":
            _menu_history(state)
        elif choice == "6":
            path = save_game(state)
            print(f"\n>> Game saved to {path}.")
        elif choice == "0":
            path = save_game(state)
            print(f"\n>> Game saved to {path}. See you on the server!")
            return
        else:
            print(">> Invalid option.")
