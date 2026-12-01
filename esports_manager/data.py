from __future__ import annotations

import random
import uuid

from .models import Player, ROLES, Tactic, Team, TournamentTier


TACTICS: dict[str, Tactic] = {
    "aggressive": Tactic(
        key="aggressive",
        name="Hyper-Aggressive Rush",
        description="Fast-paced skirmishes that lean heavily on raw mechanics. High stamina cost.",
        mechanics_weight=0.55,
        game_sense_weight=0.25,
        teamwork_weight=0.20,
        counters="macro",
        countered_by="defensive",
        stamina_cost=16,
    ),
    "macro": Tactic(
        key="macro",
        name="Map Control & Macro",
        description="Methodical rotations and objective control driven by game sense.",
        mechanics_weight=0.25,
        game_sense_weight=0.55,
        teamwork_weight=0.20,
        counters="defensive",
        countered_by="aggressive",
        stamina_cost=11,
    ),
    "defensive": Tactic(
        key="defensive",
        name="Counter-Punch & Turtle",
        description="Absorb pressure, bait overextensions, and punish with tight teamwork.",
        mechanics_weight=0.25,
        game_sense_weight=0.30,
        teamwork_weight=0.45,
        counters="aggressive",
        countered_by="macro",
        stamina_cost=10,
    ),
    "balanced": Tactic(
        key="balanced",
        name="Balanced Default",
        description="Adaptable standard playbook with no hard counters and steady stamina use.",
        mechanics_weight=0.35,
        game_sense_weight=0.35,
        teamwork_weight=0.30,
        counters="",
        countered_by="",
        stamina_cost=12,
    ),
}


TOURNAMENT_TIERS: dict[int, TournamentTier] = {
    1: TournamentTier(
        tier=1,
        name="Local LAN Cup",
        subtitle="Basement PC bangs and weekend brackets",
        entry_fee=300,
        prize_pool=3500,
        reputation_reward=15,
        opponent_rating_range=(44, 56),
        rounds_to_win=3,
    ),
    2: TournamentTier(
        tier=2,
        name="Regional Open",
        subtitle="Semi-pro squads fighting for recognition",
        entry_fee=1200,
        prize_pool=12000,
        reputation_reward=25,
        opponent_rating_range=(58, 70),
        rounds_to_win=3,
    ),
    3: TournamentTier(
        tier=3,
        name="National Championship",
        subtitle="Sponsored orgs on a televised stage",
        entry_fee=3500,
        prize_pool=35000,
        reputation_reward=40,
        opponent_rating_range=(71, 83),
        rounds_to_win=3,
    ),
    4: TournamentTier(
        tier=4,
        name="International Masters",
        subtitle="The world's elite fighting for the trophy",
        entry_fee=8000,
        prize_pool=100000,
        reputation_reward=75,
        opponent_rating_range=(84, 94),
        rounds_to_win=3,
    ),
}


HANDLES = [
    "Vex", "Kairo", "Nyx", "Sora", "Zeph", "Milo", "Riven", "Kova", "Jinxed",
    "Taz", "Echo", "Blaze", "Frost", "Dante", "Lumi", "Pulse", "Raze", "Onyx",
    "Valk", "Cinder", "Kite", "Nova", "Drift", "Shard", "Hex", "Bram", "Fynn",
    "Sable", "Rook", "Zane", "Aegis", "Flux", "Lynx", "Viper", "Quill", "Haze",
    "Stryker", "Mako", "Toro", "Kestrel", "Bane", "Wren", "Jett", "Orion",
]

OPPONENT_PREFIXES = [
    "Neon", "Iron", "Crimson", "Apex", "Shadow", "Hyper", "Frost", "Obsidian",
    "Solar", "Phantom", "Titan", "Cobalt", "Rogue", "Nova", "Vanguard", "Pulse",
]

OPPONENT_SUFFIXES = [
    "Wolves", "Syndicate", "Esports", "Gaming", "Vipers", "Knights", "Legion",
    "Dragons", "Collective", "Reapers", "Titans", "Hawks", "United", "Five",
]


def _clamp(val: int, lo: int = 25, hi: int = 99) -> int:
    return max(lo, min(hi, val))


def generate_player(
    tier: int,
    role: str | None = None,
    used_handles: set[str] | None = None,
    rng: random.Random | None = None,
) -> Player:
    rng = rng or random.Random()
    used_handles = used_handles or set()

    available = [h for h in HANDLES if h not in used_handles]
    if available:
        handle = rng.choice(available)
    else:
        handle = f"{rng.choice(HANDLES)}{rng.randint(10, 99)}"

    chosen_role = role or rng.choice(ROLES)

    # Base stat ranges scale with tier (1..4)
    base_low = {1: 42, 2: 55, 3: 68, 4: 80}.get(tier, 45)
    base_high = {1: 60, 2: 74, 3: 86, 4: 96}.get(tier, 62)

    mech = rng.randint(base_low, base_high)
    sense = rng.randint(base_low, base_high)
    teamwork = rng.randint(base_low, base_high)

    # Subtle role affinity
    if chosen_role == "IGL":
        sense = _clamp(sense + 6)
        teamwork = _clamp(teamwork + 4)
    elif chosen_role in ("Entry", "Carry"):
        mech = _clamp(mech + 6)
    elif chosen_role == "Support":
        teamwork = _clamp(teamwork + 7)
    elif chosen_role == "Flex":
        mech = _clamp(mech + 2)
        sense = _clamp(sense + 2)
        teamwork = _clamp(teamwork + 2)

    overall = round(mech * 0.40 + sense * 0.35 + teamwork * 0.25)
    salary = max(150, int(((overall - 20) ** 2) * 0.24 // 25 * 25))
    signing_fee = salary * rng.randint(3, 5)
    age = rng.randint(17, 26)

    return Player(
        id=uuid.uuid4().hex[:8],
        handle=handle,
        role=chosen_role,
        mechanics=mech,
        game_sense=sense,
        teamwork=teamwork,
        stamina=rng.randint(85, 100),
        morale=rng.randint(65, 85),
        salary=salary,
        signing_fee=signing_fee,
        age=age,
    )


def generate_starter_roster(rng: random.Random | None = None) -> list[Player]:
    rng = rng or random.Random()
    used: set[str] = set()
    roster: list[Player] = []
    for role in ROLES:
        p = generate_player(tier=1, role=role, used_handles=used, rng=rng)
        used.add(p.handle)
        roster.append(p)
    return roster


def generate_free_agents(
    tier: int,
    count: int = 6,
    exclude_handles: set[str] | None = None,
    rng: random.Random | None = None,
) -> list[Player]:
    rng = rng or random.Random()
    used = set(exclude_handles or set())
    agents: list[Player] = []
    for _ in range(count):
        # Mix of current tier and occasional prospect from tier+1
        roll_tier = min(4, tier + (1 if rng.random() < 0.25 else 0))
        p = generate_player(tier=roll_tier, used_handles=used, rng=rng)
        used.add(p.handle)
        agents.append(p)
    agents.sort(key=lambda p: p.overall, reverse=True)
    return agents


def generate_opponent_team(
    tier: int,
    difficulty_bump: int = 0,
    rng: random.Random | None = None,
) -> Team:
    rng = rng or random.Random()
    spec = TOURNAMENT_TIERS[tier]
    lo, hi = spec.opponent_rating_range
    target = _clamp(rng.randint(lo, hi) + difficulty_bump, 35, 96)

    prefix = rng.choice(OPPONENT_PREFIXES)
    suffix = rng.choice(OPPONENT_SUFFIXES)
    name = f"{prefix} {suffix}"
    tag = (prefix[:2] + suffix[:1]).upper()

    used: set[str] = set()
    roster: list[Player] = []
    for role in ROLES:
        p = generate_player(tier=tier, role=role, used_handles=used, rng=rng)
        used.add(p.handle)
        # Nudge stats toward target rating for balanced bracket progression
        delta = target - p.overall
        p.mechanics = _clamp(p.mechanics + delta + rng.randint(-4, 4))
        p.game_sense = _clamp(p.game_sense + delta + rng.randint(-4, 4))
        p.teamwork = _clamp(p.teamwork + delta + rng.randint(-4, 4))
        roster.append(p)

    tactic_key = rng.choice(list(TACTICS.keys()))
    return Team(
        name=name,
        tag=tag,
        roster=roster,
        tactic_key=tactic_key,
        chemistry=rng.randint(55, 85),
    )
