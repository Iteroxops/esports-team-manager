from __future__ import annotations

from .data import GAME_TITLES, TACTICS, TOURNAMENT_TIERS
from .engine import (
    clear_finished_tournament,
    create_new_game,
    get_league_standings,
    hire_staff,
    launch_division,
    perform_weekly_action,
    play_league_matchday,
    play_next_tournament_match,
    promote_academy_player,
    refresh_market,
    renew_contract,
    scout_youth,
    set_tactic,
    sign_free_agent,
    start_tournament,
    switch_division,
)
from .models import GameState
from .storage import DEFAULT_SAVE_PATH, load_game, save_game


LINE = "=" * 74
SUBLINE = "-" * 74


def _prompt(label: str) -> str:
    try:
        return input(label).strip()
    except (EOFError, KeyboardInterrupt):
        print("\nExiting game.")
        raise SystemExit(0)


def _print_header(state: GameState) -> None:
    div = state.current_division
    title = GAME_TITLES[div.title_key]
    tier = TOURNAMENT_TIERS[div.current_tier]
    tac = TACTICS[div.tactic_key]
    print(f"\n{LINE}")
    print(
        f"  {state.org_name} [{state.org_tag}]  |  S{state.season} W{state.week}  |  "
        f"Budget: ${state.budget:,}  |  Rep: {state.reputation}"
    )
    print(
        f"  Division: {title.name} ({title.genre})  |  T{tier.tier} {tier.name}  |  "
        f"OVR {div.average_overall}  |  Chem {div.chemistry}%  |  {tac.name}"
    )
    print(LINE)


def _menu_divisions(state: GameState) -> None:
    print("\n--- MULTI-TITLE ORGANIZATION ---")
    keys = list(GAME_TITLES.keys())
    for idx, k in enumerate(keys, start=1):
        spec = GAME_TITLES[k]
        if k in state.divisions:
            d = state.divisions[k]
            act = " [ACTIVE]" if state.active_title == k else ""
            print(f"[{idx}] {spec.name} ({spec.genre}) — Tier {d.current_tier} OVR {d.average_overall}{act}")
        else:
            print(f"[{idx}] LAUNCH {spec.name} ({spec.genre}) — Cost: ${spec.unlock_cost:,}, Rep: {spec.unlock_rep}")
    print("[0] Back")
    c = _prompt("> ")
    if c.isdigit() and 1 <= int(c) <= len(keys):
        k = keys[int(c) - 1]
        if k in state.divisions:
            _, msg = switch_division(state, k)
        else:
            _, msg = launch_division(state, k)
        print(f"\n>> {msg}")


def _menu_roster(state: GameState) -> None:
    div = state.current_division
    print("\n--- ROSTER & FREE AGENTS ---")
    for idx, p in enumerate(div.roster, start=1):
        role_tag = "STR" if p.is_starter else "BNC"
        print(
            f"{idx}. [{role_tag}] {p.handle:<10} {p.role:<7} Age {p.age} "
            f"OVR {p.overall}/{p.potential}  STAM {p.stamina}%  CTR {p.contract_weeks}w  ${p.salary}/wk"
        )
    print("\nFree Agents:")
    for idx, p in enumerate(div.free_agents, start=1):
        print(
            f"  F{idx}. {p.handle:<10} {p.role:<7} Age {p.age} OVR {p.overall}/{p.potential} "
            f"Fee ${p.signing_fee:,}  ${p.salary}/wk"
        )
    print("\n[1] Sign Free Agent  [2] Renew Contract  [3] Scout Market ($200)  [0] Back")
    c = _prompt("> ")
    if c == "1":
        raw = _prompt("Free agent # (1..6): ")
        if raw.isdigit() and 1 <= int(raw) <= len(div.free_agents):
            _, msg = sign_free_agent(state, div.free_agents[int(raw) - 1].id)
            print(f">> {msg}")
    elif c == "2":
        raw = _prompt("Roster # to renew: ")
        if raw.isdigit() and 1 <= int(raw) <= len(div.roster):
            _, msg = renew_contract(state, div.roster[int(raw) - 1].id)
            print(f">> {msg}")
    elif c == "3":
        _, msg = refresh_market(state)
        print(f">> {msg}")


def _menu_academy_staff(state: GameState) -> None:
    div = state.current_division
    print("\n--- YOUTH ACADEMY & STAFF ---")
    print("Academy:")
    for idx, p in enumerate(div.academy, start=1):
        print(f"  {idx}. {p.handle} ({p.role}, Age {p.age}) OVR {p.overall} / POT {p.potential}")
    print("Staff:", ", ".join(f"{s.name} (Lv.{s.level} {s.role})" for s in div.staff) or "None")
    print("Staff Market:")
    for idx, s in enumerate(div.staff_market, start=1):
        print(f"  S{idx}. {s.name} — Lv.{s.level} {s.role.title()} (Hire ${s.hiring_fee:,}, ${s.salary}/wk)")
    print("[1] Youth Trial ($350)  [2] Promote Prospect  [3] Hire Staff  [0] Back")
    c = _prompt("> ")
    if c == "1":
        _, msg = scout_youth(state)
        print(f">> {msg}")
    elif c == "2":
        raw = _prompt("Academy # to promote: ")
        if raw.isdigit() and 1 <= int(raw) <= len(div.academy):
            _, msg = promote_academy_player(state, div.academy[int(raw) - 1].id)
            print(f">> {msg}")
    elif c == "3":
        raw = _prompt("Staff # to hire: ")
        if raw.isdigit() and 1 <= int(raw) <= len(div.staff_market):
            _, msg = hire_staff(state, div.staff_market[int(raw) - 1].id)
            print(f">> {msg}")


def _menu_league_and_cup(state: GameState) -> None:
    div = state.current_division
    print("\n--- PERSISTENT LEAGUE STANDINGS ---")
    for row in get_league_standings(state):
        mark = "*" if row["is_player"] else " "
        print(f"{mark}{row['rank']:>2}. {row['name']:<20} [{row['tag']:<3}]  {row['wins']}W-{row['losses']}L  Pts {row['points']}")
    print("\n[1] Play Next League Matchday  [2] Enter/Continue Tier Cup  [0] Back")
    c = _prompt("> ")
    if c == "1":
        _, msg, res = play_league_matchday(state)
        print(f"\n>> {msg}")
        if res:
            for h in res.highlights:
                print(f"   - {h}")
    elif c == "2":
        if not div.active_tournament:
            ok, msg = start_tournament(state, div.current_tier)
            print(f">> {msg}")
            if not ok:
                return
        while div.active_tournament and not div.active_tournament.eliminated and not div.active_tournament.champion:
            br = div.active_tournament
            cur = br.rounds[br.round_index]
            print(f"\n>>> {cur['round_name']} vs {cur['opponent']['name']} (OVR {cur['opponent']['average_overall']})")
            _prompt("Press Enter to play match...")
            _, msg, res = play_next_tournament_match(state)
            print(f">> {msg}")
            if res:
                for h in res.highlights:
                    print(f"   - {h}")
        clear_finished_tournament(state)


def run_cli() -> None:
    print(LINE)
    print("        ESPORTS TEAM MANAGER  (v0.2.0 — CLI Mode)")
    print("  Tip: Run 'python web.py' for the full dark-mode Web Dashboard!")
    print(LINE)

    state: GameState | None = None
    if DEFAULT_SAVE_PATH.exists():
        print("[1] Continue Saved Career   [2] Start New Career")
        if _prompt("> ") == "1":
            state = load_game()

    if state is None:
        name = _prompt("Org Name (e.g. Nova Syndicate): ")
        tag = _prompt("Org Tag (e.g. NVS): ")
        print("Starting Title: [1] StrikeZone (FPS)  [2] Aether Arena (MOBA)  [3] Apex Circuit (Arena)")
        tmap = {"1": "strikezone", "2": "aether_arena", "3": "apex_circuit"}
        tkey = tmap.get(_prompt("> "), "strikezone")
        state = create_new_game(name, tag, starting_title=tkey)

    while True:
        _print_header(state)
        print("[1] Roster & Transfers   [2] Tactics   [3] Weekly Training/Rest/Sponsor")
        print("[4] League & Tier Cup    [5] Academy & Staff   [6] Switch/Launch Division")
        print("[7] Save Game            [0] Save & Quit")
        c = _prompt("> ")
        if c == "1":
            _menu_roster(state)
        elif c == "2":
            keys = list(TACTICS.keys())
            for i, k in enumerate(keys, 1):
                print(f"[{i}] {TACTICS[k].name}")
            tc = _prompt("> ")
            if tc.isdigit() and 1 <= int(tc) <= len(keys):
                _, msg = set_tactic(state, keys[int(tc) - 1])
                print(f">> {msg}")
        elif c == "3":
            print("[1] Mechanics ($300) [2] VOD ($250) [3] Scrims ($200) [4] Rest [5] Sponsor")
            amap = {"1": "mechanics", "2": "strategy", "3": "scrims", "4": "rest", "5": "sponsor"}
            a = amap.get(_prompt("> "))
            if a:
                _, msg = perform_weekly_action(state, a)
                print(f">> {msg}")
        elif c == "4":
            _menu_league_and_cup(state)
        elif c == "5":
            _menu_academy_staff(state)
        elif c == "6":
            _menu_divisions(state)
        elif c == "7":
            save_game(state)
            print(">> Saved.")
        elif c == "0":
            save_game(state)
            print(">> Saved. Goodbye!")
            return
