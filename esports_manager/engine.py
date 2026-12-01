from __future__ import annotations

import random

from .data import (
    GAME_TITLES,
    TACTICS,
    TOURNAMENT_TIERS,
    generate_free_agents,
    generate_league_rivals,
    generate_player,
    generate_staff_market,
    generate_starter_roster,
)
from .models import (
    Division,
    GameState,
    MatchResult,
    Player,
    RivalTeam,
    TournamentBracketState,
)


def _clamp(val: int, lo: int = 0, hi: int = 100) -> int:
    return max(lo, min(hi, val))


def _all_used_handles(state: GameState) -> set[str]:
    used: set[str] = set()
    for div in state.divisions.values():
        for p in div.roster + div.academy + div.free_agents:
            used.add(p.handle)
        for r in div.rivals:
            for p in r.roster:
                used.add(p.handle)
    return used


def _build_division(title_key: str, tier: int = 1, rng: random.Random | None = None) -> Division:
    rng = rng or random.Random()
    roster = generate_starter_roster(title_key=title_key, tier=tier, rng=rng)
    used = {p.handle for p in roster}
    academy = [
        generate_player(title_key=title_key, tier=tier, used_handles=used, is_academy=True, rng=rng)
        for _ in range(2)
    ]
    used.update(p.handle for p in academy)
    rivals = generate_league_rivals(title_key=title_key, tier=tier, exclude_handles=used, rng=rng)
    for r in rivals:
        used.update(p.handle for p in r.roster)
    free_agents = generate_free_agents(title_key=title_key, tier=tier, count=6, exclude_handles=used, rng=rng)
    staff_market = generate_staff_market(tier=tier, rng=rng)
    return Division(
        title_key=title_key,
        roster=roster,
        academy=academy,
        staff=[],
        tactic_key="balanced",
        chemistry=58,
        current_tier=tier,
        rivals=rivals,
        free_agents=free_agents,
        staff_market=staff_market,
    )


def create_new_game(
    org_name: str,
    org_tag: str,
    starting_title: str = "strikezone",
    rng: random.Random | None = None,
) -> GameState:
    rng = rng or random.Random()
    title_key = starting_title if starting_title in GAME_TITLES else "strikezone"
    div = _build_division(title_key=title_key, tier=1, rng=rng)
    clean_name = org_name.strip() or "Underdog Esports"
    clean_tag = (org_tag.strip()[:4] or "UND").upper()
    state = GameState(
        org_name=clean_name,
        org_tag=clean_tag,
        divisions={title_key: div},
        active_title=title_key,
        budget=8000,
        reputation=12,
        week=1,
        season=1,
        finance_history=[{"week": 1, "budget": 8000, "net": 0}],
        history=[
            f"Week 1: Founded {clean_name} [{clean_tag}] with a {GAME_TITLES[title_key].name} division."
        ],
    )
    return state


def switch_division(state: GameState, title_key: str) -> tuple[bool, str]:
    if title_key not in state.divisions:
        return False, "You have not launched that division yet."
    state.active_title = title_key
    return True, f"Switched active division to {GAME_TITLES[title_key].name}."


def launch_division(
    state: GameState,
    title_key: str,
    rng: random.Random | None = None,
) -> tuple[bool, str]:
    if title_key not in GAME_TITLES:
        return False, "Unknown esports title."
    if title_key in state.divisions:
        return False, "Division already active."
    spec = GAME_TITLES[title_key]
    if state.budget < spec.unlock_cost:
        return False, f"Need ${spec.unlock_cost:,} to launch {spec.name} (have ${state.budget:,})."
    if state.reputation < spec.unlock_rep:
        return False, f"Need {spec.unlock_rep} reputation to launch {spec.name} (have {state.reputation})."

    state.budget -= spec.unlock_cost
    state.divisions[title_key] = _build_division(title_key=title_key, tier=1, rng=rng)
    state.active_title = title_key
    msg = f"Expanded into {spec.name} ({spec.genre}) for ${spec.unlock_cost:,}!"
    state.history.append(f"Week {state.week}: {msg}")
    return True, msg


def _roster_power(
    roster: list[Player],
    required_size: int,
    tactic_key: str,
    chemistry: int,
    opponent_tactic_key: str,
    analyst_level: int = 0,
) -> tuple[float, str]:
    tactic = TACTICS[tactic_key]
    starters = [p for p in roster if p.is_starter] or roster
    if not starters:
        return 0.0, "No active starters!"

    player_scores = []
    for p in starters[:required_size]:
        weighted = (
            p.mechanics * tactic.mechanics_weight
            + p.game_sense * tactic.game_sense_weight
            + p.teamwork * tactic.teamwork_weight
        )
        fatigue_factor = 0.65 + 0.35 * (_clamp(p.stamina) / 100.0)
        morale_factor = 0.85 + 0.30 * (_clamp(p.morale) / 100.0)
        player_scores.append(weighted * fatigue_factor * morale_factor)

    base_power = sum(player_scores) / len(player_scores)
    if len(starters) < required_size:
        base_power *= len(starters) / float(required_size)

    chem_bonus = 0.90 + 0.20 * (_clamp(chemistry) / 100.0)
    unique_roles = {p.role for p in starters[:required_size]}
    role_bonus = 1.0 + (len(unique_roles) - max(2, required_size - 1)) * 0.025
    power = base_power * chem_bonus * role_bonus

    # Analyst enhances counter bonus & mitigates getting countered
    counter_edge = 0.08 + min(0.05, analyst_level * 0.01)
    counter_penalty = max(0.04, 0.08 - analyst_level * 0.008)

    note = "Even tactical matchup."
    if tactic.counters == opponent_tactic_key:
        power *= 1.0 + counter_edge
        note = (
            f"{tactic.name} countered {TACTICS[opponent_tactic_key].name} "
            f"(+{round(counter_edge * 100)}% edge)!"
        )
    elif tactic.countered_by == opponent_tactic_key:
        power *= 1.0 - counter_penalty
        note = (
            f"{TACTICS[opponent_tactic_key].name} countered {tactic.name} "
            f"(-{round(counter_penalty * 100)}% edge)."
        )

    return power, note


def simulate_division_match(
    state: GameState,
    division: Division,
    opponent: RivalTeam,
    context: str = "League",
    rng: random.Random | None = None,
) -> MatchResult:
    rng = rng or random.Random()
    spec = GAME_TITLES[division.title_key]
    analyst_lvl = division.staff_level("analyst")

    p_power, tac_note = _roster_power(
        division.roster,
        spec.roster_size,
        division.tactic_key,
        division.chemistry,
        opponent.tactic_key,
        analyst_level=analyst_lvl,
    )
    o_power, _ = _roster_power(
        opponent.roster,
        spec.roster_size,
        opponent.tactic_key,
        opponent.chemistry,
        division.tactic_key,
        analyst_level=0,
    )

    diff = p_power - o_power
    unit_win_prob = 1.0 / (1.0 + 10.0 ** (-diff / 17.0))
    unit_win_prob = max(0.14, min(0.86, unit_win_prob))

    p_score = 0
    o_score = 0
    step = 0
    highlights: list[str] = []
    starters = division.starters or division.roster
    contrib: dict[str, int] = {p.handle: 0 for p in starters}

    if division.title_key == "aether_arena":
        win_t = [
            "Map {r}: {h} ({role}) snowballs mid-game and secures Baron to close the nexus!",
            "Map {r}: Flawless 5v5 teamfight led by {h} sweeps {opp} at Elder Dragon!",
            "Map {r}: {h} out-rotates {opp} on the side lanes for a decisive map win.",
        ]
        loss_t = [
            "Map {r}: {opp}'s {opp_h} takes over the late-game teamfights to claim the map.",
            "Map {r}: {opp} controls vision and steals the key objective.",
        ]
    elif division.title_key == "apex_circuit":
        win_t = [
            "Set {r}: {h} ({role}) chains ultimates for a clean arena wipe!",
            "Set {r}: {h} clutches the overtime point capture against {opp}!",
            "Set {r}: Tight tri-synergy from {h} shuts down {opp}'s dive comp.",
        ]
        loss_t = [
            "Set {r}: {opp}'s {opp_h} locks down the control point in overtime.",
            "Set {r}: {opp} punishes an early overextension to take the set.",
        ]
    else:
        win_t = [
            "Round {r}: {h} ({role}) opens the site with a crisp double-entry!",
            "Round {r}: {h} calls a textbook mid-round fake — clean retake denied.",
            "Round {r}: {h} clutches a tense 1v2 to swing momentum!",
            "Round {r}: Coordinated utility from {h} shuts down {opp}'s push.",
        ]
        loss_t = [
            "Round {r}: {opp} breaks through the flank and secures the objective.",
            "Round {r}: {opp}'s {opp_h} lands a multi-frag to stall the push.",
            "Round {r}: {opp} reads the rotation and locks down the bombsite.",
        ]

    target = spec.win_target
    while p_score < target and o_score < target:
        step += 1
        if rng.random() < unit_win_prob:
            p_score += 1
            star = rng.choice(starters)
            contrib[star.handle] += 1
            if target <= 3 or step in (1, 6, 12, 18) or p_score in (7, target - 1, target):
                highlights.append(
                    rng.choice(win_t).format(r=step, h=star.handle, role=star.role, opp=opponent.tag)
                )
        else:
            o_score += 1
            opp_star = rng.choice(opponent.roster)
            if target <= 3 or step in (3, 9, 15, 20) or o_score in (7, target - 1, target):
                highlights.append(
                    rng.choice(loss_t).format(r=step, opp=opponent.tag, opp_h=opp_star.handle)
                )

    won = p_score > o_score
    mvp = max(contrib, key=lambda h: contrib[h])

    # Fatigue, morale, and small match experience gain for young starters
    stamina_drain = TACTICS[division.tactic_key].stamina_cost
    for p in starters:
        p.stamina = _clamp(p.stamina - stamina_drain)
        p.morale = _clamp(p.morale + (6 if won else -6))
        if p.age <= 22 and p.overall < p.potential and rng.random() < (0.30 if won else 0.15):
            stat = rng.choice(["mechanics", "game_sense", "teamwork"])
            setattr(p, stat, _clamp(getattr(p, stat) + 1, 25, 99))

    division.chemistry = _clamp(division.chemistry + (3 if won else -2))
    if won:
        division.wins += 1
    else:
        division.losses += 1

    res = MatchResult(
        opponent_name=opponent.name,
        opponent_tag=opponent.tag,
        opponent_tactic=opponent.tactic_key,
        player_score=p_score,
        opponent_score=o_score,
        won=won,
        mvp_handle=mvp,
        highlights=highlights[:6],
        tactical_note=tac_note,
        score_unit=spec.score_unit,
        context=context,
    )
    division.last_match = res
    return res


def _advance_week_tick(state: GameState, rng: random.Random) -> list[str]:
    """Process payroll, stipends, contracts, academy growth, aging, and market refreshes."""
    notes: list[str] = []
    stipend = 450 + state.reputation * 28 + len(state.divisions) * 200
    payroll = state.total_weekly_payroll
    net = stipend - payroll
    state.budget += net
    state.week += 1
    state.finance_history.append({"week": state.week, "budget": state.budget, "net": net})
    if len(state.finance_history) > 30:
        state.finance_history = state.finance_history[-30:]

    net_str = f"+${net:,}" if net >= 0 else f"-${abs(net):,}"
    notes.append(f"Finances: +${stipend:,} stipend, -${payroll:,} payroll (net {net_str}).")

    # Every 16 weeks is a new season -> players age +1 and veterans may decline/retire
    is_new_season = (state.week - 1) % 16 == 0
    if is_new_season:
        state.season += 1
        notes.append(f"Season {state.season} begins! Players aged +1 year.")

    for title_key, div in state.divisions.items():
        coach_lvl = div.staff_level("coach")
        scout_lvl = div.staff_level("scout")
        spec = GAME_TITLES[title_key]

        # Passive bench stamina recovery
        for p in div.bench:
            p.stamina = _clamp(p.stamina + 15)

        # Academy passive growth
        for y in div.academy:
            if y.overall < y.potential and rng.random() < (0.35 + coach_lvl * 0.10):
                stat = rng.choice(["mechanics", "game_sense", "teamwork"])
                setattr(y, stat, _clamp(getattr(y, stat) + 1, 25, 99))

        # Contract countdown & aging
        departed: list[Player] = []
        for p in list(div.roster):
            p.contract_weeks -= 1
            if p.contract_weeks <= 0:
                departed.append(p)
            elif p.contract_weeks == 3:
                notes.append(f"[{spec.name}] {p.handle}'s contract expires in 3 weeks!")

            if is_new_season:
                p.age += 1
                if p.age >= 28:
                    p.mechanics = _clamp(p.mechanics - rng.randint(1, 2), 25, 99)
                    if p.age >= 30 and rng.random() < 0.35:
                        departed.append(p)
                        notes.append(f"[{spec.name}] Veteran {p.handle} (age {p.age}) retired!")

        for p in departed:
            if p in div.roster:
                div.roster.remove(p)
                notes.append(f"[{spec.name}] {p.handle} left the roster.")
                # Auto-promote bench or generate emergency sub if starters drop below required
                if len(div.starters) < spec.roster_size:
                    if div.bench:
                        div.bench[0].is_starter = True
                    elif div.academy:
                        sub = div.academy.pop(0)
                        sub.is_academy = False
                        sub.is_starter = True
                        div.roster.append(sub)
                        notes.append(f"[{spec.name}] Auto-promoted academy prospect {sub.handle}.")

        if is_new_season:
            for y in div.academy:
                y.age += 1

        # Refresh free agents every 2 weeks and staff market every 4 weeks
        if state.week % 2 == 1:
            div.free_agents = generate_free_agents(
                title_key=title_key,
                tier=div.current_tier,
                count=6,
                exclude_handles=_all_used_handles(state),
                scout_level=scout_lvl,
                rng=rng,
            )
        if state.week % 4 == 1:
            div.staff_market = generate_staff_market(tier=div.current_tier, rng=rng)

    return notes


def perform_weekly_action(
    state: GameState,
    action: str,
    rng: random.Random | None = None,
) -> tuple[bool, str]:
    rng = rng or random.Random()
    div = state.current_division
    coach_lvl = div.staff_level("coach")
    costs = {"mechanics": 300, "strategy": 250, "scrims": 200, "rest": 0, "sponsor": 0}
    if action not in costs:
        return False, "Unknown weekly action."

    cost = costs[action]
    if state.budget < cost:
        return False, f"Need ${cost:,} (have ${state.budget:,})."

    state.budget -= cost
    summary = ""

    def _grow(p: Player, attr: str, base_hi: int) -> None:
        bonus = 1 if (coach_lvl >= 2 and rng.random() < 0.45) else 0
        cap_room = p.overall < p.potential
        gain = rng.randint(1, base_hi) + bonus if cap_room else (1 if rng.random() < 0.35 else 0)
        setattr(p, attr, _clamp(getattr(p, attr) + gain, 25, 99))

    if action == "mechanics":
        for p in div.roster:
            _grow(p, "mechanics", 3)
            p.stamina = _clamp(p.stamina - 13)
        summary = f"Mechanics Bootcamp complete! (Coach Lv.{coach_lvl} bonus applied)."
    elif action == "strategy":
        for p in div.roster:
            _grow(p, "game_sense", 3)
            p.stamina = _clamp(p.stamina - 10)
        summary = f"VOD Review & Macro session complete! (Coach Lv.{coach_lvl} bonus applied)."
    elif action == "scrims":
        for p in div.roster:
            _grow(p, "teamwork", 2)
            p.stamina = _clamp(p.stamina - 11)
        chem_gain = rng.randint(4, 7) + (1 if coach_lvl >= 1 else 0)
        div.chemistry = _clamp(div.chemistry + chem_gain)
        summary = f"Team Scrims complete! Teamwork improved and chemistry +{chem_gain}."
    elif action == "rest":
        for p in div.roster:
            p.stamina = _clamp(p.stamina + 30)
            p.morale = _clamp(p.morale + 9)
        summary = "Rest & Recovery week complete! +30 stamina, +9 morale."
    elif action == "sponsor":
        payout = 750 + state.reputation * 40 + len(state.divisions) * 250
        rep_gain = rng.randint(2, 5)
        state.budget += payout
        state.reputation += rep_gain
        for p in div.roster:
            p.stamina = _clamp(p.stamina - 6)
        summary = f"Sponsor Showcase & Stream earned +${payout:,} and +{rep_gain} reputation!"

    tick_notes = _advance_week_tick(state, rng)
    state.history.append(f"Week {state.week - 1} [{GAME_TITLES[div.title_key].name}]: {summary}")
    return True, "\n".join([summary] + tick_notes)


def get_league_standings(state: GameState, title_key: str | None = None) -> list[dict]:
    div = state.divisions[title_key] if title_key else state.current_division
    rows = [
        {
            "id": "PLAYER",
            "name": state.org_name,
            "tag": state.org_tag,
            "is_player": True,
            "ovr": div.average_overall,
            "wins": div.league_wins,
            "losses": div.league_losses,
            "round_diff": div.league_round_diff,
            "points": div.league_points,
        }
    ]
    for r in div.rivals:
        rows.append(
            {
                "id": r.id,
                "name": r.name,
                "tag": r.tag,
                "is_player": False,
                "ovr": r.average_overall,
                "wins": r.wins,
                "losses": r.losses,
                "round_diff": r.round_diff,
                "points": r.points,
            }
        )
    rows.sort(key=lambda x: (x["points"], x["round_diff"], x["wins"]), reverse=True)
    for idx, row in enumerate(rows, start=1):
        row["rank"] = idx
    return rows


def play_league_matchday(
    state: GameState,
    rng: random.Random | None = None,
) -> tuple[bool, str, MatchResult | None]:
    """Play 1 persistent league matchday against the scheduled rival and sim AI matches."""
    rng = rng or random.Random()
    div = state.current_division
    if not div.rivals:
        div.rivals = generate_league_rivals(
            title_key=div.title_key, tier=div.current_tier, exclude_handles=_all_used_handles(state), rng=rng
        )

    opp = div.rivals[div.season_matchday % len(div.rivals)]
    res = simulate_division_match(state, div, opp, context=f"League Matchday {div.season_matchday + 1}", rng=rng)

    diff = res.player_score - res.opponent_score
    if res.won:
        div.league_wins += 1
        div.league_points += 3
        opp.losses += 1
        prize = 250 * div.current_tier
        state.budget += prize
        state.reputation += 2
    else:
        div.league_losses += 1
        opp.wins += 1
        opp.points += 3
        prize = 0

    div.league_round_diff += diff
    opp.round_diff -= diff

    # Simulate other 6 rivals paired up
    others = [r for r in div.rivals if r.id != opp.id]
    rng.shuffle(others)
    for i in range(0, len(others) - 1, 2):
        a, b = others[i], others[i + 1]
        p_a = 1.0 / (1.0 + 10.0 ** (-(a.average_overall - b.average_overall) / 14.0))
        margin = rng.randint(1, 5)
        if rng.random() < p_a:
            a.wins += 1
            a.points += 3
            a.round_diff += margin
            b.losses += 1
            b.round_diff -= margin
        else:
            b.wins += 1
            b.points += 3
            b.round_diff += margin
            a.losses += 1
            a.round_diff -= margin

    div.season_matchday += 1
    season_note = ""
    if div.season_matchday >= 7:
        # Regular split complete -> pay split standing bonus and reset split table
        standings = get_league_standings(state)
        my_rank = next(r["rank"] for r in standings if r["is_player"])
        split_bonus = max(300, (9 - my_rank) * 350 * div.current_tier)
        state.budget += split_bonus
        state.reputation += max(1, 6 - my_rank)
        season_note = f" Split complete! Finished #{my_rank} (+${split_bonus:,} split payout)."
        div.season_matchday = 0
        div.league_wins = 0
        div.league_losses = 0
        div.league_round_diff = 0
        div.league_points = 0
        for r in div.rivals:
            r.wins = r.losses = r.round_diff = r.points = 0

    tick_notes = _advance_week_tick(state, rng)
    summary = (
        f"League vs {opp.name} [{opp.tag}]: "
        f"{'WIN' if res.won else 'LOSS'} {res.player_score}-{res.opponent_score}"
        f"{f' (+${prize:,})' if prize else ''}.{season_note}"
    )
    state.history.append(f"Week {state.week - 1} [{GAME_TITLES[div.title_key].name}]: {summary}")
    return True, "\n".join([summary] + tick_notes), res


# --- Roster, Transfers, Contracts, Academy, Staff ---

def set_tactic(state: GameState, tactic_key: str) -> tuple[bool, str]:
    if tactic_key not in TACTICS:
        return False, "Unknown tactic."
    state.current_division.tactic_key = tactic_key
    return True, f"Active tactic set to: {TACTICS[tactic_key].name}."


def toggle_starter(state: GameState, player_id: str) -> tuple[bool, str]:
    div = state.current_division
    spec = GAME_TITLES[div.title_key]
    player = next((p for p in div.roster if p.id == player_id), None)
    if not player:
        return False, "Player not found."
    if player.is_starter:
        if len(div.starters) <= 1:
            return False, "Must keep at least 1 starter."
        player.is_starter = False
        return True, f"Moved {player.handle} to the bench."
    else:
        if len(div.starters) >= spec.roster_size:
            return False, f"Starting lineup is full ({spec.roster_size}/{spec.roster_size}). Bench a starter first."
        player.is_starter = True
        return True, f"Moved {player.handle} into the starting lineup."


def renew_contract(state: GameState, player_id: str) -> tuple[bool, str]:
    div = state.current_division
    player = next((p for p in div.roster if p.id == player_id), None)
    if not player:
        return False, "Player not found."
    bonus = player.salary * 2
    if state.budget < bonus:
        return False, f"Renewal signing bonus is ${bonus:,}."
    state.budget -= bonus
    player.contract_weeks += 16
    player.morale = _clamp(player.morale + 10)
    msg = f"Renewed {player.handle}'s contract (+16 weeks) for ${bonus:,} bonus."
    state.history.append(f"Week {state.week}: {msg}")
    return True, msg


def release_player(state: GameState, player_id: str) -> tuple[bool, str]:
    div = state.current_division
    spec = GAME_TITLES[div.title_key]
    player = next((p for p in div.roster if p.id == player_id), None)
    if not player:
        return False, "Player not found."
    if len(div.roster) <= spec.roster_size:
        return False, f"Cannot release below minimum roster size ({spec.roster_size}). Sign a replacement first."
    div.roster.remove(player)
    div.chemistry = _clamp(div.chemistry - 4)
    return True, f"Released {player.handle} from the roster."


def sign_free_agent(
    state: GameState,
    agent_id: str,
    replace_player_id: str | None = None,
) -> tuple[bool, str]:
    div = state.current_division
    spec = GAME_TITLES[div.title_key]
    agent = next((p for p in div.free_agents if p.id == agent_id), None)
    if not agent:
        return False, "Free agent not found."
    if state.budget < agent.signing_fee:
        return False, f"Need ${agent.signing_fee:,} signing fee (have ${state.budget:,})."

    max_roster = spec.roster_size + 3  # starters + up to 3 bench
    if replace_player_id:
        old = next((p for p in div.roster if p.id == replace_player_id), None)
        if not old:
            return False, "Player to replace not found."
        was_starter = old.is_starter
        div.roster.remove(old)
        agent.is_starter = was_starter
        div.roster.append(agent)
        div.free_agents.remove(agent)
        state.budget -= agent.signing_fee
        div.chemistry = _clamp(div.chemistry - 7)
        msg = f"Signed {agent.handle} (OVR {agent.overall}) for ${agent.signing_fee:,}, replacing {old.handle}."
    else:
        if len(div.roster) >= max_roster:
            return False, f"Roster + bench full ({max_roster} max). Choose a player to replace."
        agent.is_starter = len(div.starters) < spec.roster_size
        div.roster.append(agent)
        div.free_agents.remove(agent)
        state.budget -= agent.signing_fee
        div.chemistry = _clamp(div.chemistry - 4)
        slot = "starter" if agent.is_starter else "bench"
        msg = f"Signed {agent.handle} (OVR {agent.overall}) as {slot} for ${agent.signing_fee:,}."

    state.history.append(f"Week {state.week}: {msg}")
    return True, msg


def buyout_rival_player(
    state: GameState,
    rival_id: str,
    player_id: str,
    rng: random.Random | None = None,
) -> tuple[bool, str]:
    rng = rng or random.Random()
    div = state.current_division
    spec = GAME_TITLES[div.title_key]
    rival = next((r for r in div.rivals if r.id == rival_id), None)
    if not rival:
        return False, "Rival team not found."
    target = next((p for p in rival.roster if p.id == player_id), None)
    if not target:
        return False, "Player not found on rival team."
    max_roster = spec.roster_size + 3
    if len(div.roster) >= max_roster:
        return False, f"Roster + bench full ({max_roster} max). Release a player first."
    if state.budget < target.buyout_fee:
        return False, f"Buyout requires ${target.buyout_fee:,} (have ${state.budget:,})."

    state.budget -= target.buyout_fee
    rival.roster.remove(target)
    # Rival signs an emergency replacement
    replacement = generate_player(
        title_key=div.title_key, tier=rival.tier, role=target.role, used_handles=_all_used_handles(state), rng=rng
    )
    rival.roster.append(replacement)

    target.is_starter = len(div.starters) < spec.roster_size
    target.contract_weeks = 18
    div.roster.append(target)
    div.chemistry = _clamp(div.chemistry - 5)
    msg = f"Bought out {target.handle} (OVR {target.overall}) from {rival.name} for ${target.buyout_fee:,}!"
    state.history.append(f"Week {state.week}: {msg}")
    return True, msg


def refresh_market(state: GameState, rng: random.Random | None = None) -> tuple[bool, str]:
    cost = 200
    if state.budget < cost:
        return False, f"Scouting refresh costs ${cost:,}."
    div = state.current_division
    state.budget -= cost
    div.free_agents = generate_free_agents(
        title_key=div.title_key,
        tier=div.current_tier,
        count=6,
        exclude_handles=_all_used_handles(state),
        scout_level=div.staff_level("scout"),
        rng=rng,
    )
    return True, f"Scouted 6 new free agents (-${cost:,})."


def scout_youth(state: GameState, rng: random.Random | None = None) -> tuple[bool, str]:
    div = state.current_division
    if len(div.academy) >= 4:
        return False, "Youth academy is full (4/4). Promote or release a prospect first."
    cost = 350
    if state.budget < cost:
        return False, f"Youth scouting trial costs ${cost:,}."
    state.budget -= cost
    prospect = generate_player(
        title_key=div.title_key,
        tier=div.current_tier,
        used_handles=_all_used_handles(state),
        is_academy=True,
        scout_level=div.staff_level("scout"),
        rng=rng,
    )
    div.academy.append(prospect)
    msg = (
        f"Recruited youth prospect {prospect.handle} (Age {prospect.age}, "
        f"OVR {prospect.overall}, POT {prospect.potential}) to Academy!"
    )
    state.history.append(f"Week {state.week}: {msg}")
    return True, msg


def promote_academy_player(state: GameState, player_id: str) -> tuple[bool, str]:
    div = state.current_division
    spec = GAME_TITLES[div.title_key]
    prospect = next((p for p in div.academy if p.id == player_id), None)
    if not prospect:
        return False, "Academy prospect not found."
    max_roster = spec.roster_size + 3
    if len(div.roster) >= max_roster:
        return False, f"Main roster + bench full ({max_roster} max). Release a player first."
    div.academy.remove(prospect)
    prospect.is_academy = False
    prospect.is_starter = len(div.starters) < spec.roster_size
    prospect.contract_weeks = 20
    div.roster.append(prospect)
    msg = f"Promoted {prospect.handle} (OVR {prospect.overall}, POT {prospect.potential}) to the main squad!"
    state.history.append(f"Week {state.week}: {msg}")
    return True, msg


def release_academy_player(state: GameState, player_id: str) -> tuple[bool, str]:
    div = state.current_division
    prospect = next((p for p in div.academy if p.id == player_id), None)
    if not prospect:
        return False, "Academy prospect not found."
    div.academy.remove(prospect)
    return True, f"Released academy prospect {prospect.handle}."


def hire_staff(state: GameState, staff_id: str) -> tuple[bool, str]:
    div = state.current_division
    candidate = next((s for s in div.staff_market if s.id == staff_id), None)
    if not candidate:
        return False, "Staff candidate not found."
    if state.budget < candidate.hiring_fee:
        return False, f"Need ${candidate.hiring_fee:,} hiring fee (have ${state.budget:,})."
    # Replace existing staff of the same role
    div.staff = [s for s in div.staff if s.role != candidate.role]
    div.staff.append(candidate)
    div.staff_market.remove(candidate)
    state.budget -= candidate.hiring_fee
    msg = f"Hired {candidate.name} as Lv.{candidate.level} {candidate.role.title()} (-${candidate.hiring_fee:,})."
    state.history.append(f"Week {state.week}: {msg}")
    return True, msg


def fire_staff(state: GameState, staff_id: str) -> tuple[bool, str]:
    div = state.current_division
    member = next((s for s in div.staff if s.id == staff_id), None)
    if not member:
        return False, "Staff member not found."
    div.staff.remove(member)
    return True, f"Parted ways with {member.name} ({member.role.title()})."


# --- Interactive Tournament Bracket ---

def start_tournament(
    state: GameState,
    tier: int,
    rng: random.Random | None = None,
) -> tuple[bool, str]:
    rng = rng or random.Random()
    div = state.current_division
    if tier not in TOURNAMENT_TIERS:
        return False, "Invalid tournament tier."
    if tier > div.current_tier:
        return False, "That tier is locked! Win your current tier Championship first."
    spec = TOURNAMENT_TIERS[tier]
    if state.budget < spec.entry_fee:
        return False, f"Entry fee is ${spec.entry_fee:,} (have ${state.budget:,})."

    state.budget -= spec.entry_fee
    # Build 3-round bracket using rivals from the tier (or freshly generated if lower tier)
    if tier == div.current_tier and len(div.rivals) >= 3:
        pool = sorted(div.rivals, key=lambda r: r.average_overall)
        opponents = [pool[1], pool[len(pool) // 2], pool[-1]]
    else:
        opponents = generate_league_rivals(
            title_key=div.title_key, tier=tier, exclude_handles=_all_used_handles(state), rng=rng
        )[:3]

    round_names = ["Quarterfinal", "Semifinal", "Grand Final"]
    rounds = []
    for rname, opp in zip(round_names, opponents):
        rounds.append(
            {
                "round_name": rname,
                "opponent": opp.to_dict(),
                "result": None,
            }
        )

    div.active_tournament = TournamentBracketState(
        tier=tier,
        name=spec.name,
        entry_fee=spec.entry_fee,
        prize_pool=spec.prize_pool,
        round_index=0,
        rounds=rounds,
    )
    return True, f"Entered {spec.name} (-${spec.entry_fee:,}). Quarterfinal ready!"


def play_next_tournament_match(
    state: GameState,
    rng: random.Random | None = None,
) -> tuple[bool, str, MatchResult | None]:
    rng = rng or random.Random()
    div = state.current_division
    br = div.active_tournament
    if not br:
        return False, "No active tournament.", None
    if br.eliminated or br.champion or br.round_index >= len(br.rounds):
        return False, "Tournament is already finished.", None

    cur = br.rounds[br.round_index]
    opp = RivalTeam.from_dict(cur["opponent"])
    res = simulate_division_match(state, div, opp, context=f"{br.name} — {cur['round_name']}", rng=rng)
    cur["result"] = res.to_dict()

    if res.won:
        br.round_index += 1
        if br.round_index >= len(br.rounds):
            br.champion = True
            br.outcome_message = _settle_tournament(state, div, br.tier, rounds_won=len(br.rounds), rng=rng)
            return True, br.outcome_message, res
        return True, f"Won {cur['round_name']} ({res.player_score}-{res.opponent_score})! Advance to {br.rounds[br.round_index]['round_name']}.", res
    else:
        br.eliminated = True
        br.outcome_message = _settle_tournament(state, div, br.tier, rounds_won=br.round_index, rng=rng)
        return True, br.outcome_message, res


def clear_finished_tournament(state: GameState) -> tuple[bool, str]:
    div = state.current_division
    if not div.active_tournament:
        return False, "No tournament to clear."
    div.active_tournament = None
    return True, "Cleared tournament bracket."


def _settle_tournament(
    state: GameState,
    div: Division,
    tier: int,
    rounds_won: int,
    rng: random.Random,
) -> str:
    spec = TOURNAMENT_TIERS[tier]
    title_name = GAME_TITLES[div.title_key].name

    if rounds_won >= spec.rounds_to_win:
        prize = spec.prize_pool
        rep = spec.reputation_reward
        state.budget += prize
        state.reputation += rep
        state.championships.append(f"S{state.season} W{state.week}: {title_name} — {spec.name} Champion")
        unlock_note = ""
        if tier > div.highest_tier_won:
            div.highest_tier_won = tier
        if tier == div.current_tier and tier < max(TOURNAMENT_TIERS):
            div.current_tier += 1
            # Promote division to new tier's persistent league!
            div.rivals = generate_league_rivals(
                title_key=div.title_key, tier=div.current_tier, exclude_handles=_all_used_handles(state), rng=rng
            )
            div.season_matchday = 0
            div.league_wins = div.league_losses = div.league_round_diff = div.league_points = 0
            unlock_note = f" PROMOTED TO TIER {div.current_tier}: {TOURNAMENT_TIERS[div.current_tier].name}!"
        elif tier == max(TOURNAMENT_TIERS):
            unlock_note = f" WORLD CHAMPIONS OF {title_name.upper()}!"
        msg = f"CHAMPIONS of {spec.name}! Won ${prize:,} and +{rep} rep.{unlock_note}"
    elif rounds_won == 2:
        prize = int(spec.prize_pool * 0.35)
        rep = int(spec.reputation_reward * 0.45)
        state.budget += prize
        state.reputation += rep
        msg = f"Runner-up in {spec.name}! Earned ${prize:,} and +{rep} rep."
    elif rounds_won == 1:
        prize = int(spec.prize_pool * 0.15)
        rep = int(spec.reputation_reward * 0.20)
        state.budget += prize
        state.reputation += rep
        msg = f"Reached Semifinals of {spec.name}. Earned ${prize:,} and +{rep} rep."
    else:
        msg = f"Eliminated in the Quarterfinals of {spec.name}."

    _advance_week_tick(state, rng)
    state.history.append(f"Week {state.week - 1} [{title_name}]: {msg}")
    return msg
