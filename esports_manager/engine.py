from __future__ import annotations

import random

from .data import (
    TACTICS,
    TOURNAMENT_TIERS,
    generate_free_agents,
    generate_opponent_team,
    generate_starter_roster,
)
from .models import GameState, MatchResult, Player, Team


def _clamp(val: int, lo: int = 0, hi: int = 100) -> int:
    return max(lo, min(hi, val))


def create_new_game(team_name: str, team_tag: str, rng: random.Random | None = None) -> GameState:
    rng = rng or random.Random()
    roster = generate_starter_roster(rng=rng)
    team = Team(
        name=team_name.strip() or "Underdog Five",
        tag=(team_tag.strip()[:4] or "UND").upper(),
        roster=roster,
        tactic_key="balanced",
        chemistry=55,
    )
    used = {p.handle for p in roster}
    free_agents = generate_free_agents(tier=1, count=6, exclude_handles=used, rng=rng)
    state = GameState(
        team=team,
        budget=6000,
        reputation=10,
        week=1,
        current_tier=1,
        free_agents=free_agents,
        history=[f"Week 1: Founded {team.name} [{team.tag}]. Ready for the Local LAN Cup!"],
    )
    return state


def calculate_team_power(team: Team, opponent_tactic_key: str) -> tuple[float, str]:
    """Compute effective match power incorporating stats, tactic weights, chemistry, and counters."""
    tactic = TACTICS[team.tactic_key]
    if not team.roster:
        return 0.0, "No active players!"

    player_scores = []
    for p in team.roster:
        weighted = (
            p.mechanics * tactic.mechanics_weight
            + p.game_sense * tactic.game_sense_weight
            + p.teamwork * tactic.teamwork_weight
        )
        fatigue_factor = 0.65 + 0.35 * (_clamp(p.stamina) / 100.0)
        morale_factor = 0.85 + 0.30 * (_clamp(p.morale) / 100.0)
        player_scores.append(weighted * fatigue_factor * morale_factor)

    base_power = sum(player_scores) / len(player_scores)

    # Roster size penalty if fewer than 5 players
    if len(team.roster) < 5:
        base_power *= len(team.roster) / 5.0

    # Chemistry & role coverage
    chem_bonus = 0.90 + 0.20 * (_clamp(team.chemistry) / 100.0)
    role_bonus = team.role_coverage_bonus()
    power = base_power * chem_bonus * role_bonus

    # Tactical matchup rock-paper-scissors
    note = "Even tactical matchup."
    if tactic.counters == opponent_tactic_key:
        power *= 1.08
        note = f"{tactic.name} countered {TACTICS[opponent_tactic_key].name} (+8% edge)!"
    elif tactic.countered_by == opponent_tactic_key:
        power *= 0.92
        note = f"{TACTICS[opponent_tactic_key].name} countered {tactic.name} (-8% edge)."

    return power, note


def simulate_match(
    player_team: Team,
    opponent: Team,
    rng: random.Random | None = None,
) -> MatchResult:
    """Simulate a first-to-13 rounds match with play-by-play highlights."""
    rng = rng or random.Random()
    p_power, tac_note = calculate_team_power(player_team, opponent.tactic_key)
    o_power, _ = calculate_team_power(opponent, player_team.tactic_key)

    # Win probability per round using logistic curve
    diff = p_power - o_power
    round_win_prob = 1.0 / (1.0 + 10.0 ** (-diff / 18.0))
    round_win_prob = max(0.12, min(0.88, round_win_prob))

    p_score = 0
    o_score = 0
    highlights: list[str] = []
    round_num = 0
    player_contributions: dict[str, int] = {p.handle: 0 for p in player_team.roster}

    win_templates = [
        "Round {r}: {h} ({role}) opens the site with a crisp double-entry!",
        "Round {r}: {h} calls a textbook mid-round fake — clean retake denied.",
        "Round {r}: {h} clutches a tense 1v2 to swing momentum!",
        "Round {r}: Coordinated utility from {h} shuts down {opp}'s push.",
    ]
    loss_templates = [
        "Round {r}: {opp} breaks through the flank and secures the objective.",
        "Round {r}: {opp}'s {opp_h} lands a multi-frag to stall the push.",
        "Round {r}: {opp} reads the rotation and locks down the bombsite.",
    ]

    while p_score < 13 and o_score < 13:
        round_num += 1
        if rng.random() < round_win_prob:
            p_score += 1
            star = rng.choice(player_team.roster)
            player_contributions[star.handle] += 1
            if round_num in (1, 6, 12, 18) or p_score in (7, 12, 13):
                tmpl = rng.choice(win_templates)
                highlights.append(
                    tmpl.format(r=round_num, h=star.handle, role=star.role, opp=opponent.tag)
                )
        else:
            o_score += 1
            opp_star = rng.choice(opponent.roster)
            if round_num in (3, 9, 15, 20) or o_score in (7, 12, 13):
                tmpl = rng.choice(loss_templates)
                highlights.append(
                    tmpl.format(r=round_num, opp=opponent.tag, opp_h=opp_star.handle)
                )

    won = p_score > o_score
    mvp = max(player_contributions, key=lambda h: player_contributions[h])

    # Apply post-match fatigue & morale changes
    stamina_drain = TACTICS[player_team.tactic_key].stamina_cost
    for p in player_team.roster:
        p.stamina = _clamp(p.stamina - stamina_drain)
        p.morale = _clamp(p.morale + (6 if won else -7))

    player_team.chemistry = _clamp(player_team.chemistry + (3 if won else -2))

    return MatchResult(
        opponent_name=opponent.name,
        opponent_tag=opponent.tag,
        opponent_tactic=opponent.tactic_key,
        player_score=p_score,
        opponent_score=o_score,
        won=won,
        mvp_handle=mvp,
        highlights=highlights[:6],
        tactical_note=tac_note,
    )


def perform_weekly_action(
    state: GameState,
    action: str,
    rng: random.Random | None = None,
) -> tuple[bool, str]:
    """Execute one weekly management action, advance the week, and settle finances."""
    rng = rng or random.Random()
    team = state.team
    costs = {
        "mechanics": 300,
        "strategy": 250,
        "scrims": 200,
        "rest": 0,
        "sponsor": 0,
    }
    if action not in costs:
        return False, "Unknown action."

    cost = costs[action]
    if state.budget < cost:
        return False, f"Not enough budget (need ${cost:,}, have ${state.budget:,})."

    state.budget -= cost
    summary = ""

    if action == "mechanics":
        for p in team.roster:
            gain = rng.randint(1, 3)
            p.mechanics = _clamp(p.mechanics + gain, 25, 99)
            p.stamina = _clamp(p.stamina - 14)
        summary = "Mechanics Bootcamp complete! Roster mechanics improved (+1 to +3), stamina -14."
    elif action == "strategy":
        for p in team.roster:
            gain = rng.randint(1, 3)
            p.game_sense = _clamp(p.game_sense + gain, 25, 99)
            p.stamina = _clamp(p.stamina - 10)
        summary = "VOD Review complete! Roster game sense improved (+1 to +3), stamina -10."
    elif action == "scrims":
        for p in team.roster:
            gain = rng.randint(1, 2)
            p.teamwork = _clamp(p.teamwork + gain, 25, 99)
            p.stamina = _clamp(p.stamina - 12)
        chem_gain = rng.randint(4, 7)
        team.chemistry = _clamp(team.chemistry + chem_gain)
        summary = f"Team Scrims complete! Teamwork up and team chemistry +{chem_gain}."
    elif action == "rest":
        for p in team.roster:
            p.stamina = _clamp(p.stamina + 28)
            p.morale = _clamp(p.morale + 8)
        summary = "Rest week complete! Roster recovered +28 stamina and +8 morale."
    elif action == "sponsor":
        payout = 600 + state.reputation * 35
        rep_gain = rng.randint(2, 5)
        state.budget += payout
        state.reputation += rep_gain
        for p in team.roster:
            p.stamina = _clamp(p.stamina - 6)
        summary = f"Sponsor & community stream earned +${payout:,} and +{rep_gain} reputation!"

    # Weekly upkeep and passive sponsor stipend
    stipend = 400 + state.reputation * 20
    payroll = team.weekly_payroll
    net = stipend - payroll
    state.budget += net
    state.week += 1

    # Refresh free agents every 2 weeks
    if state.week % 2 == 1:
        used = {p.handle for p in team.roster}
        state.free_agents = generate_free_agents(
            tier=state.current_tier, count=6, exclude_handles=used, rng=rng
        )

    net_str = f"+${net:,}" if net >= 0 else f"-${abs(net):,}"
    finance_note = (
        f"Weekly finances: +${stipend:,} sponsor stipend, -${payroll:,} payroll "
        f"(net {net_str})."
    )
    full_msg = f"{summary}\n{finance_note}"
    state.history.append(f"Week {state.week - 1}: {summary}")
    return True, full_msg


def sign_free_agent(
    state: GameState,
    agent_index: int,
    replace_index: int | None = None,
) -> tuple[bool, str]:
    if agent_index < 0 or agent_index >= len(state.free_agents):
        return False, "Invalid free agent selection."

    agent = state.free_agents[agent_index]
    if state.budget < agent.signing_fee:
        return False, (
            f"Cannot afford {agent.handle}'s signing fee "
            f"(${agent.signing_fee:,} needed, ${state.budget:,} available)."
        )

    roster = state.team.roster
    if len(roster) >= 5:
        if replace_index is None or replace_index < 0 or replace_index >= len(roster):
            return False, "Roster is full (5/5). Choose a player to replace."
        released = roster.pop(replace_index)
        state.budget -= agent.signing_fee
        roster.insert(replace_index, agent)
        state.free_agents.pop(agent_index)
        state.team.chemistry = _clamp(state.team.chemistry - 8)
        msg = (
            f"Signed {agent.handle} ({agent.role}, OVR {agent.overall}) for ${agent.signing_fee:,}, "
            f"replacing {released.handle}. Chemistry -8."
        )
    else:
        state.budget -= agent.signing_fee
        roster.append(agent)
        state.free_agents.pop(agent_index)
        state.team.chemistry = _clamp(state.team.chemistry - 4)
        msg = f"Signed {agent.handle} ({agent.role}, OVR {agent.overall}) for ${agent.signing_fee:,}."

    state.history.append(f"Week {state.week}: {msg}")
    return True, msg


def refresh_market(state: GameState, rng: random.Random | None = None) -> tuple[bool, str]:
    cost = 200
    if state.budget < cost:
        return False, f"Scouting refresh costs ${cost:,}."
    state.budget -= cost
    used = {p.handle for p in state.team.roster}
    state.free_agents = generate_free_agents(
        tier=state.current_tier, count=6, exclude_handles=used, rng=rng
    )
    return True, f"Scouted 6 new free agents (-${cost:,})."


def set_tactic(state: GameState, tactic_key: str) -> tuple[bool, str]:
    if tactic_key not in TACTICS:
        return False, "Unknown tactic."
    state.team.tactic_key = tactic_key
    return True, f"Active tactic set to: {TACTICS[tactic_key].name}."


def build_tournament_bracket(
    tier: int,
    rng: random.Random | None = None,
) -> list[tuple[str, Team]]:
    """Create Quarterfinal, Semifinal, and Grand Final opponents with escalating difficulty."""
    rng = rng or random.Random()
    round_names = ["Quarterfinal", "Semifinal", "Grand Final"]
    bracket: list[tuple[str, Team]] = []
    for idx, rname in enumerate(round_names):
        opp = generate_opponent_team(tier=tier, difficulty_bump=idx * 2, rng=rng)
        bracket.append((rname, opp))
    return bracket


def settle_tournament_outcome(
    state: GameState,
    tier: int,
    rounds_won: int,
) -> str:
    """Award prizes, reputation, and unlock next tier based on tournament finish."""
    spec = TOURNAMENT_TIERS[tier]
    if rounds_won >= spec.rounds_to_win:
        prize = spec.prize_pool
        rep = spec.reputation_reward
        state.budget += prize
        state.reputation += rep
        state.championships.append(f"Week {state.week}: {spec.name} Champion")
        unlock_note = ""
        if tier > state.highest_tier_won:
            state.highest_tier_won = tier
        if tier == state.current_tier and tier < max(TOURNAMENT_TIERS):
            state.current_tier += 1
            next_name = TOURNAMENT_TIERS[state.current_tier].name
            unlock_note = f"\nUNLOCKED NEXT TIER: {next_name}!"
        elif tier == max(TOURNAMENT_TIERS):
            unlock_note = "\nYOU CONQUERED THE INTERNATIONAL MASTERS! WORLD CHAMPIONS!"
        msg = (
            f"CHAMPIONS of {spec.name}! Won ${prize:,} and +{rep} reputation!"
            f"{unlock_note}"
        )
    elif rounds_won == 2:
        prize = int(spec.prize_pool * 0.35)
        rep = int(spec.reputation_reward * 0.45)
        state.budget += prize
        state.reputation += rep
        msg = f"Runner-up in {spec.name}! Earned ${prize:,} and +{rep} reputation."
    elif rounds_won == 1:
        prize = int(spec.prize_pool * 0.15)
        rep = int(spec.reputation_reward * 0.20)
        state.budget += prize
        state.reputation += rep
        msg = f"Reached Semifinals of {spec.name}. Earned ${prize:,} and +{rep} reputation."
    else:
        msg = f"Eliminated in the Quarterfinals of {spec.name}. Regroup and train!"

    state.week += 1
    state.history.append(f"Week {state.week - 1}: {msg.splitlines()[0]}")
    return msg
