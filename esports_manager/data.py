from __future__ import annotations

import random
import uuid

from .models import (
    GameTitleSpec,
    Player,
    RivalTeam,
    StaffMember,
    Tactic,
    TournamentTier,
)


GAME_TITLES: dict[str, GameTitleSpec] = {
    "strikezone": GameTitleSpec(
        key="strikezone",
        name="StrikeZone",
        genre="Tactical FPS",
        roster_size=5,
        roles=("IGL", "Entry", "AWPer", "Support", "Lurker"),
        unlock_cost=0,
        unlock_rep=0,
        win_target=13,
        score_unit="rounds",
        description="5v5 round-based tactical shooter emphasizing precision aim, executes, and mid-round calling.",
    ),
    "aether_arena": GameTitleSpec(
        key="aether_arena",
        name="Aether Arena",
        genre="MOBA",
        roster_size=5,
        roles=("Top", "Jungle", "Mid", "ADC", "Support"),
        unlock_cost=5500,
        unlock_rep=20,
        win_target=2,
        score_unit="maps",
        description="5v5 lane-and-objective MOBA decided in Bo3 series with macro rotations and teamfights.",
    ),
    "apex_circuit": GameTitleSpec(
        key="apex_circuit",
        name="Apex Circuit",
        genre="Arena Battler",
        roster_size=3,
        roles=("Tank", "DPS", "Support"),
        unlock_cost=4000,
        unlock_rep=15,
        win_target=3,
        score_unit="sets",
        description="Fast-paced 3v3 hero arena battler with tight synergy and high-octane Bo5 sets.",
    ),
}


TACTICS: dict[str, Tactic] = {
    "aggressive": Tactic(
        key="aggressive",
        name="Hyper-Aggressive Rush",
        description="Fast-paced skirmishes leaning on raw mechanics. High stamina drain.",
        mechanics_weight=0.55,
        game_sense_weight=0.25,
        teamwork_weight=0.20,
        counters="macro",
        countered_by="defensive",
        stamina_cost=15,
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
        subtitle="Basement PC bangs and regional qualifiers",
        entry_fee=350,
        prize_pool=4000,
        reputation_reward=15,
        opponent_rating_range=(45, 57),
        rounds_to_win=3,
    ),
    2: TournamentTier(
        tier=2,
        name="Regional Open",
        subtitle="Semi-pro organizations fighting for league spots",
        entry_fee=1200,
        prize_pool=14000,
        reputation_reward=25,
        opponent_rating_range=(58, 70),
        rounds_to_win=3,
    ),
    3: TournamentTier(
        tier=3,
        name="National Championship",
        subtitle="Franchise orgs on a televised LAN stage",
        entry_fee=3500,
        prize_pool=38000,
        reputation_reward=40,
        opponent_rating_range=(71, 83),
        rounds_to_win=3,
    ),
    4: TournamentTier(
        tier=4,
        name="International Masters",
        subtitle="The world's elite fighting for the championship trophy",
        entry_fee=8000,
        prize_pool=110000,
        reputation_reward=80,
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
    "Koda", "Yuki", "Siren", "Talon", "Cyrus", "Nero", "Vera", "Lyra", "Axel",
    "Kael", "Mira", "Ryze", "Tusk", "Zora", "Vane", "Kuro", "Soren", "Dax",
]

STAFF_FIRST = ["Alex", "Morgan", "Sam", "Elena", "Kenji", "Marcus", "Priya", "Lukas", "Hana", "Victor", "Tessa", "Devon"]
STAFF_LAST = ["Chen", "Vance", "Park", "Kowalski", "Sato", "Reyes", "Lindqvist", "Bauer", "Alvarez", "Mercer", "Cho", "Novak"]

RIVAL_POOLS: dict[int, list[tuple[str, str]]] = {
    1: [
        ("Neon Wolves", "NWV"), ("Basement Five", "B5"), ("Cobalt Gamers", "CBG"),
        ("Lag Spikes", "LAG"), ("Pixel Punks", "PXP"), ("Iron Mice", "IRM"),
        ("Midnight LAN", "MLN"), ("Turbo Geeks", "TBG"),
    ],
    2: [
        ("Crimson Syndicate", "CRS"), ("Apex Vipers", "APV"), ("Rogue Collective", "RGC"),
        ("Solar Knights", "SLK"), ("Frost Legion", "FRL"), ("Vanguard Gaming", "VNG"),
        ("Pulse Esports", "PLS"), ("Obsidian Hawks", "OBH"),
    ],
    3: [
        ("Titan Reapers", "TTR"), ("Phantom Dynasty", "PHD"), ("Hyperion Pro", "HYP"),
        ("Astral United", "AST"), ("Valiant Core", "VLC"), ("Monarch Gaming", "MNG"),
        ("Apex Dominion", "APD"), ("Sovereign Five", "SVF"),
    ],
    4: [
        ("Seoul Strikers", "SEO"), ("Nordic Crown", "NRC"), ("Olympus Prime", "OLY"),
        ("Dragonfire Global", "DFG"), ("Atlantis Elite", "ATL"), ("Zenith World", "ZNW"),
        ("Imperium X", "IMX"), ("Celestial Esports", "CEL"),
    ],
}


def _clamp(val: int, lo: int = 25, hi: int = 99) -> int:
    return max(lo, min(hi, val))


def generate_player(
    title_key: str,
    tier: int,
    role: str | None = None,
    used_handles: set[str] | None = None,
    is_academy: bool = False,
    scout_level: int = 0,
    rng: random.Random | None = None,
) -> Player:
    rng = rng or random.Random()
    used_handles = used_handles or set()
    spec = GAME_TITLES[title_key]

    available = [h for h in HANDLES if h not in used_handles]
    handle = rng.choice(available) if available else f"{rng.choice(HANDLES)}{rng.randint(10, 99)}"
    chosen_role = role or rng.choice(spec.roles)

    if is_academy:
        age = rng.randint(16, 18)
        base_low = {1: 35, 2: 44, 3: 54, 4: 64}.get(tier, 38)
        base_high = {1: 50, 2: 60, 3: 70, 4: 78}.get(tier, 52)
    else:
        age = rng.randint(18, 27)
        base_low = {1: 42, 2: 55, 3: 68, 4: 80}.get(tier, 45)
        base_high = {1: 59, 2: 73, 3: 85, 4: 95}.get(tier, 60)

    scout_bonus = min(5, scout_level)
    mech = _clamp(rng.randint(base_low, base_high) + rng.randint(0, scout_bonus // 2))
    sense = _clamp(rng.randint(base_low, base_high) + rng.randint(0, scout_bonus // 2))
    teamwork = _clamp(rng.randint(base_low, base_high) + rng.randint(0, scout_bonus // 2))

    # Role affinity
    if chosen_role in ("IGL", "Jungle", "Tank"):
        sense = _clamp(sense + 5)
        teamwork = _clamp(teamwork + 3)
    elif chosen_role in ("Entry", "AWPer", "Mid", "ADC", "DPS"):
        mech = _clamp(mech + 6)
    elif chosen_role in ("Support", "Lurker", "Top"):
        teamwork = _clamp(teamwork + 6)

    overall = round(mech * 0.40 + sense * 0.35 + teamwork * 0.25)

    # Potential ceiling: younger & scouted players have higher upside
    if is_academy:
        potential = _clamp(overall + rng.randint(14, 28) + scout_level * 2, overall + 6, 98)
    elif age <= 20:
        potential = _clamp(overall + rng.randint(6, 18) + scout_level, overall + 2, 98)
    elif age <= 24:
        potential = _clamp(overall + rng.randint(1, 8), overall, 97)
    else:
        potential = overall

    salary = max(125, int(((max(25, overall) - 20) ** 2) * 0.22 // 25 * 25))
    if is_academy:
        salary = max(100, salary // 2)
    signing_fee = salary * rng.randint(3, 5)
    buyout_fee = signing_fee * 2 + max(0, (potential - overall) * 90)
    contract_weeks = rng.randint(10, 24)

    return Player(
        id=uuid.uuid4().hex[:8],
        handle=handle,
        role=chosen_role,
        mechanics=mech,
        game_sense=sense,
        teamwork=teamwork,
        potential=potential,
        age=age,
        stamina=rng.randint(86, 100),
        morale=rng.randint(68, 86),
        salary=salary,
        signing_fee=signing_fee,
        buyout_fee=buyout_fee,
        contract_weeks=contract_weeks,
        is_starter=not is_academy,
        is_academy=is_academy,
    )


def generate_starter_roster(title_key: str, tier: int = 1, rng: random.Random | None = None) -> list[Player]:
    rng = rng or random.Random()
    spec = GAME_TITLES[title_key]
    used: set[str] = set()
    roster: list[Player] = []
    for role in spec.roles:
        p = generate_player(title_key=title_key, tier=tier, role=role, used_handles=used, rng=rng)
        p.is_starter = True
        used.add(p.handle)
        roster.append(p)
    return roster


def generate_free_agents(
    title_key: str,
    tier: int,
    count: int = 6,
    exclude_handles: set[str] | None = None,
    scout_level: int = 0,
    rng: random.Random | None = None,
) -> list[Player]:
    rng = rng or random.Random()
    used = set(exclude_handles or set())
    agents: list[Player] = []
    for _ in range(count):
        roll_tier = min(4, tier + (1 if rng.random() < (0.22 + scout_level * 0.06) else 0))
        p = generate_player(
            title_key=title_key,
            tier=roll_tier,
            used_handles=used,
            scout_level=scout_level,
            rng=rng,
        )
        used.add(p.handle)
        agents.append(p)
    agents.sort(key=lambda p: p.overall, reverse=True)
    return agents


def generate_staff_market(tier: int, rng: random.Random | None = None) -> list[StaffMember]:
    rng = rng or random.Random()
    roles = [
        ("coach", "Player Development & Drills"),
        ("analyst", "Tactical Prep & Counterplay"),
        ("scout", "Youth & Transfer Discovery"),
    ]
    staff: list[StaffMember] = []
    for role, specialty in roles:
        lvl = min(5, max(1, tier + rng.choice([0, 0, 1])))
        name = f"{rng.choice(STAFF_FIRST)} {rng.choice(STAFF_LAST)}"
        salary = 200 * lvl + (lvl - 1) * 125
        hiring_fee = salary * 4
        staff.append(
            StaffMember(
                id=uuid.uuid4().hex[:8],
                name=name,
                role=role,
                level=lvl,
                salary=salary,
                hiring_fee=hiring_fee,
                specialty=specialty,
            )
        )
    return staff


def generate_league_rivals(
    title_key: str,
    tier: int,
    exclude_handles: set[str] | None = None,
    rng: random.Random | None = None,
) -> list[RivalTeam]:
    rng = rng or random.Random()
    used = set(exclude_handles or set())
    spec_tier = TOURNAMENT_TIERS[tier]
    spec_title = GAME_TITLES[title_key]
    lo, hi = spec_tier.opponent_rating_range

    pool = list(RIVAL_POOLS[tier])
    rng.shuffle(pool)
    selected = pool[:7]  # 7 rivals + player org = 8-team league

    rivals: list[RivalTeam] = []
    for idx, (name, tag) in enumerate(selected):
        # Spread rival strengths across the tier range
        target = _clamp(lo + round((hi - lo) * (idx / max(1, len(selected) - 1))) + rng.randint(-2, 2), 38, 95)
        roster: list[Player] = []
        for role in spec_title.roles:
            p = generate_player(title_key=title_key, tier=tier, role=role, used_handles=used, rng=rng)
            used.add(p.handle)
            delta = target - p.overall
            p.mechanics = _clamp(p.mechanics + delta + rng.randint(-3, 3))
            p.game_sense = _clamp(p.game_sense + delta + rng.randint(-3, 3))
            p.teamwork = _clamp(p.teamwork + delta + rng.randint(-3, 3))
            p.potential = max(p.potential, p.overall)
            roster.append(p)
        rivals.append(
            RivalTeam(
                id=uuid.uuid4().hex[:8],
                name=name,
                tag=tag,
                tier=tier,
                roster=roster,
                tactic_key=rng.choice(list(TACTICS.keys())),
                chemistry=rng.randint(58, 86),
            )
        )
    return rivals
