from __future__ import annotations

import json
import random
import uuid
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

from .data import TACTICS, TOURNAMENT_TIERS

DEFAULT_CAREER_SAVE_PATH = Path("saves") / "career_save.json"

FPS_ROLES: tuple[str, ...] = ("Entry", "AWPer", "IGL", "Support", "Lurker")

FPS_MAPS: tuple[str, ...] = (
    "Shibuya Foundry",
    "Mirage-IX",
    "Dustline",
    "Overpass-04",
    "Vertigo Spire",
    "Harbor Yard",
)

PLAYER_TRAITS: dict[str, dict[str, Any]] = {
    "aim_demon": {
        "key": "aim_demon",
        "name": "Aim Lab Demon",
        "tag": "+5 AIM",
        "desc": "Crisp flicks and raw mechanical ceiling from day one.",
        "aim": 5,
        "sense": 0,
        "teamwork": 0,
        "morale": 0,
    },
    "tactical_mind": {
        "key": "tactical_mind",
        "name": "Demo Nerd",
        "tag": "+5 SENSE",
        "desc": "Studies pro demos obsessively. High game sense and mid-round reads.",
        "aim": 0,
        "sense": 5,
        "teamwork": 0,
        "morale": 0,
    },
    "clutch_grinder": {
        "key": "clutch_grinder",
        "name": "Good Comms Grinder",
        "tag": "+5 TEAM · +10 MOR",
        "desc": "Great teammate in voice comms. Builds chemistry fast with friends.",
        "aim": 0,
        "sense": 0,
        "teamwork": 5,
        "morale": 10,
    },
}

FRIEND_HANDLES: tuple[str, ...] = (
    "Milo", "Sora", "Kenta", "Riku", "Jett", "Taro", "Niko", "Zed", "Mako", "Vex",
    "Haru", "Koi", "Dax", "Yuki", "Bram", "Ren", "Ash", "Luka", "Cade", "Hana",
    "Faye", "Toby", "Sami", "Ollie", "Kira", "Devon", "Mina", "Theo", "Juno", "Zane",
)

FRIEND_VIBES: dict[str, tuple[str, ...]] = {
    "Entry": ("Fearless first-contact rifler", "Fast site opener, loves chaos", "Sharp peek timing on T-side"),
    "AWPer": ("Ice-cold sniper on defense", "Aggressive pick-hunter", "Holds long angles all game"),
    "IGL": ("Calm mid-round caller", "Always has a strat ready", "Tracks enemy economy every round"),
    "Support": ("Flashbang & smoke encyclopedia", "Always trades teammates cleanly", "Reliable bomb-site anchor"),
    "Lurker": ("Silent late-round flanker", "Clutches 1v2s without panicking", "Reads rotations two steps ahead"),
}

PRO_TEAMS: tuple[dict[str, Any], ...] = (
    {"name": "Valkyrie Prime", "tag": "VLK", "ovr": 86, "star": "S1ren", "star_role": "AWPer"},
    {"name": "Kurogane Five", "tag": "KGF", "ovr": 84, "star": "Raiden", "star_role": "Entry"},
    {"name": "Apex Zenith", "tag": "APX", "ovr": 82, "star": "Kova", "star_role": "IGL"},
    {"name": "Neon Ronin", "tag": "NRN", "ovr": 80, "star": "Taka", "star_role": "Lurker"},
    {"name": "Solaris Esports", "tag": "SOL", "ovr": 79, "star": "Mira", "star_role": "Entry"},
    {"name": "Iron Lotus", "tag": "ILT", "ovr": 77, "star": "Haze", "star_role": "Support"},
    {"name": "Zero Meridian", "tag": "ZMR", "ovr": 83, "star": "Valk", "star_role": "AWPer"},
    {"name": "Shibuya Riot", "tag": "SBR", "ovr": 85, "star": "Kuro", "star_role": "Entry"},
)

EVENT_NAMES: tuple[tuple[str, str, int], ...] = (
    ("Shibuya LAN Open", "Playoffs", 35),
    ("Pacific Challengers", "Semifinal", 40),
    ("Tokyo Masters", "Quarterfinal", 50),
    ("StrikeZone Pro League", "Showmatch", 30),
    ("StrikeZone World Major", "Grand Final", 65),
)

AMATEUR_RIVAL_NAMES: dict[int, tuple[tuple[str, str], ...]] = {
    1: (
        ("Cafe Five", "CF5"), ("Midnight Stack", "MDN"), ("Pixel Pushers", "PXP"),
        ("Back Alley", "BAL"), ("Subway Kings", "SBK"), ("Overclocked", "OVC"), ("Southside Aim", "SSA"),
    ),
    2: (
        ("Metro Pulse", "MTP"), ("Kanto Breakers", "KTB"), ("Vector Squad", "VCT"),
        ("Redline FPS", "RDL"), ("Cobalt Crew", "CBL"), ("Drift Protocol", "DRP"), ("Echo District", "ECH"),
    ),
    3: (
        ("Osaka Vipers", "OSV"), ("Titan Forge", "TFG"), ("Hyperion Five", "HYP"),
        ("Phantom Division", "PHD"), ("Steel Horizon", "STH"), ("Aegis Core", "AEG"), ("Crimson Circuit", "CRM"),
    ),
    4: (
        ("Valkyrie Prime", "VLK"), ("Kurogane Five", "KGF"), ("Apex Zenith", "APX"),
        ("Shibuya Riot", "SBR"), ("Zero Meridian", "ZMR"), ("Solaris Esports", "SOL"), ("Neon Ronin", "NRN"),
    ),
}


def _clamp(v: int, lo: int, hi: int) -> int:
    return max(lo, min(hi, v))


def mmr_to_rank(mmr: int) -> str:
    if mmr < 1000:
        return "Bronze"
    if mmr < 1150:
        return "Silver I"
    if mmr < 1300:
        return "Silver II"
    if mmr < 1450:
        return "Gold"
    if mmr < 1650:
        return "Platinum"
    if mmr < 1850:
        return "Diamond"
    if mmr < 2100:
        return "Master"
    return "Challenger"


@dataclass
class CareerPlayer:
    id: str
    handle: str
    role: str
    age: int = 18
    aim: int = 48
    sense: int = 47
    teamwork: int = 46
    potential: int = 92
    stamina: int = 100
    morale: int = 80
    mmr: int = 1160
    trait: str = "aim_demon"
    matches_played: int = 0
    matches_won: int = 0
    total_kills: int = 0
    total_deaths: int = 0

    @property
    def overall(self) -> int:
        return round(self.aim * 0.42 + self.sense * 0.33 + self.teamwork * 0.25)

    @property
    def rank_name(self) -> str:
        return mmr_to_rank(self.mmr)

    @property
    def kd_ratio(self) -> float:
        if self.total_deaths == 0:
            return round(float(self.total_kills), 2)
        return round(self.total_kills / self.total_deaths, 2)

    def to_dict(self) -> dict[str, Any]:
        d = asdict(self)
        d["overall"] = self.overall
        d["rank_name"] = self.rank_name
        d["kd_ratio"] = self.kd_ratio
        return d

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "CareerPlayer":
        clean = {k: v for k, v in data.items() if k not in ("overall", "rank_name", "kd_ratio")}
        return cls(**clean)


@dataclass
class FriendProfile:
    id: str
    handle: str
    role: str
    age: int
    aim: int
    sense: int
    teamwork: int
    potential: int
    vibe: str
    bond: int = 35
    stamina: int = 95
    morale: int = 78
    in_stack: bool = False
    met_where: str = "Ranked PUG"

    @property
    def overall(self) -> int:
        return round(self.aim * 0.42 + self.sense * 0.33 + self.teamwork * 0.25)

    def to_dict(self) -> dict[str, Any]:
        d = asdict(self)
        d["overall"] = self.overall
        return d

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "FriendProfile":
        clean = {k: v for k, v in data.items() if k != "overall"}
        return cls(**clean)


@dataclass
class ProCareerState:
    player: CareerPlayer
    stage: str = "solo"       # "solo" | "team"
    day: int = 1
    cash: int = 400
    fans: int = 12
    hype: int = 5
    events_watched: int = 0
    friends: list[FriendProfile] = field(default_factory=list)
    recent_players: list[FriendProfile] = field(default_factory=list)
    live_events: list[dict[str, Any]] = field(default_factory=list)
    team: dict[str, Any] | None = None
    last_match: dict[str, Any] | None = None
    last_watched_event: dict[str, Any] | None = None
    trophies: list[str] = field(default_factory=list)
    journal: list[str] = field(default_factory=list)

    @property
    def week(self) -> int:
        return ((self.day - 1) // 7) + 1

    @property
    def day_of_week(self) -> str:
        names = ("MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN")
        return names[(self.day - 1) % 7]

    @property
    def stack(self) -> list[FriendProfile]:
        return [f for f in self.friends if f.in_stack]

    def milestones(self) -> list[dict[str, Any]]:
        has_team = self.stage == "team" and self.team is not None
        tier_won = (self.team or {}).get("highest_tier_won", 0)
        return [
            {"id": "first_match", "label": "Play your first StrikeZone practice match", "done": self.player.matches_played >= 1},
            {"id": "watch_event", "label": "Watch a live StrikeZone pro event as a fan", "done": self.events_watched >= 1},
            {"id": "grow_skill", "label": "Reach 55 OVR or Gold Rank through practice", "done": self.player.overall >= 55 or self.player.mmr >= 1450},
            {"id": "full_stack", "label": f"Find 4 friends for a 5-stack ({len(self.stack)}/4)", "done": len(self.stack) >= 4 or has_team},
            {"id": "start_team", "label": "Found your StrikeZone team & enter the circuit", "done": has_team},
            {"id": "win_lan", "label": "Win your first Local LAN Cup", "done": tier_won >= 1},
            {"id": "go_pro", "label": "Reach International Masters (Tier 4)", "done": (self.team or {}).get("tier", 0) >= 4},
        ]

    def to_dict(self) -> dict[str, Any]:
        return {
            "player": self.player.to_dict(),
            "stage": self.stage,
            "day": self.day,
            "week": self.week,
            "day_of_week": self.day_of_week,
            "cash": self.cash,
            "fans": self.fans,
            "hype": self.hype,
            "events_watched": self.events_watched,
            "friends": [f.to_dict() for f in self.friends],
            "recent_players": [f.to_dict() for f in self.recent_players],
            "live_events": list(self.live_events),
            "team": self.team,
            "last_match": self.last_match,
            "last_watched_event": self.last_watched_event,
            "trophies": list(self.trophies),
            "journal": list(self.journal),
            "milestones": self.milestones(),
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "ProCareerState":
        return cls(
            player=CareerPlayer.from_dict(data["player"]),
            stage=data.get("stage", "solo"),
            day=data.get("day", 1),
            cash=data.get("cash", 400),
            fans=data.get("fans", 12),
            hype=data.get("hype", 5),
            events_watched=data.get("events_watched", 0),
            friends=[FriendProfile.from_dict(f) for f in data.get("friends", [])],
            recent_players=[FriendProfile.from_dict(f) for f in data.get("recent_players", [])],
            live_events=list(data.get("live_events", [])),
            team=data.get("team"),
            last_match=data.get("last_match"),
            last_watched_event=data.get("last_watched_event"),
            trophies=list(data.get("trophies", [])),
            journal=list(data.get("journal", [])),
        )


def _gen_friend(
    base_ovr: int,
    exclude_handles: set[str],
    preferred_roles: list[str] | None = None,
    met_where: str = "Ranked PUG",
    rng: random.Random | None = None,
) -> FriendProfile:
    rng = rng or random.Random()
    pool = [h for h in FRIEND_HANDLES if h.lower() not in exclude_handles]
    handle = rng.choice(pool) if pool else f"Ace{rng.randint(10, 99)}"
    role = rng.choice(preferred_roles) if preferred_roles else rng.choice(FPS_ROLES)
    aim = _clamp(base_ovr + rng.randint(-6, 7), 38, 88)
    sense = _clamp(base_ovr + rng.randint(-6, 7), 38, 88)
    teamwork = _clamp(base_ovr + rng.randint(-5, 8), 40, 88)
    if role == "AWPer":
        aim = _clamp(aim + 4, 40, 92)
    elif role == "IGL":
        sense = _clamp(sense + 5, 40, 92)
    elif role == "Support":
        teamwork = _clamp(teamwork + 5, 40, 92)
    elif role == "Entry":
        aim = _clamp(aim + 3, 40, 92)
    ovr = round(aim * 0.42 + sense * 0.33 + teamwork * 0.25)
    age = rng.randint(17, 21)
    potential = _clamp(ovr + rng.randint(12, 30), ovr + 6, 95)
    vibe = rng.choice(FRIEND_VIBES[role])
    return FriendProfile(
        id=str(uuid.uuid4())[:8],
        handle=handle,
        role=role,
        age=age,
        aim=aim,
        sense=sense,
        teamwork=teamwork,
        potential=potential,
        vibe=vibe,
        bond=rng.randint(28, 45),
        stamina=rng.randint(85, 100),
        morale=rng.randint(70, 86),
        in_stack=False,
        met_where=met_where,
    )


def _generate_live_events(rng: random.Random, count: int = 3) -> list[dict[str, Any]]:
    teams = list(PRO_TEAMS)
    rng.shuffle(teams)
    events: list[dict[str, Any]] = []
    for i in range(count):
        ta = teams[(i * 2) % len(teams)]
        tb = teams[(i * 2 + 1) % len(teams)]
        ev_name, stage, ticket = rng.choice(EVENT_NAMES)
        events.append({
            "id": str(uuid.uuid4())[:8],
            "event_name": ev_name,
            "stage": stage,
            "map_name": rng.choice(FPS_MAPS),
            "team_a": ta,
            "team_b": tb,
            "ticket_cost": ticket,
            "watched": False,
            "result": None,
        })
    return events


def _generate_rivals_for_tier(tier: int, rng: random.Random) -> list[dict[str, Any]]:
    spec = TOURNAMENT_TIERS[tier]
    lo, hi = spec.opponent_rating_range
    names = AMATEUR_RIVAL_NAMES.get(tier, AMATEUR_RIVAL_NAMES[1])
    tactics = list(TACTICS.keys())
    rivals = []
    for name, tag in names:
        rivals.append({
            "id": str(uuid.uuid4())[:8],
            "name": name,
            "tag": tag,
            "ovr": rng.randint(lo, hi),
            "tactic_key": rng.choice(tactics),
            "wins": 0,
            "losses": 0,
            "round_diff": 0,
            "points": 0,
        })
    return rivals


def create_pro_career(
    handle: str = "Kairo",
    role: str = "Entry",
    trait: str = "aim_demon",
    rng: random.Random | None = None,
) -> ProCareerState:
    rng = rng or random.Random()
    clean_handle = (handle or "Kairo").strip()[:18] or "Kairo"
    clean_role = role if role in FPS_ROLES else "Entry"
    tr = PLAYER_TRAITS.get(trait, PLAYER_TRAITS["aim_demon"])

    base_aim, base_sense, base_team = 48, 47, 46
    if clean_role == "AWPer":
        base_aim += 3
    elif clean_role == "IGL":
        base_sense += 3
    elif clean_role == "Support":
        base_team += 3
    elif clean_role == "Entry":
        base_aim += 2
    elif clean_role == "Lurker":
        base_sense += 2

    player = CareerPlayer(
        id="me",
        handle=clean_handle,
        role=clean_role,
        age=18,
        aim=base_aim + tr["aim"],
        sense=base_sense + tr["sense"],
        teamwork=base_team + tr["teamwork"],
        potential=rng.randint(89, 96),
        stamina=100,
        morale=_clamp(78 + tr["morale"], 50, 100),
        mmr=1160,
        trait=tr["key"],
    )

    used = {clean_handle.lower()}
    # Seed 2 initial local players on LFG so the Friends tab isn't empty on Day 1
    missing_roles = [r for r in FPS_ROLES if r != clean_role]
    recents = []
    for i in range(2):
        p = _gen_friend(player.overall, used, [missing_roles[i % len(missing_roles)]], "Local Discord LFG", rng)
        used.add(p.handle.lower())
        recents.append(p)

    state = ProCareerState(
        player=player,
        stage="solo",
        day=1,
        cash=400,
        fans=12,
        hype=5,
        recent_players=recents,
        live_events=_generate_live_events(rng, count=3),
        journal=[
            f"Day 1: Age 18. {clean_handle} ({clean_role}) starts the StrikeZone Road to Pro."
        ],
    )
    return state


def _advance_day(state: ProCareerState, rng: random.Random) -> list[str]:
    notes: list[str] = []
    state.day += 1

    # Mild passive recovery for friends
    for f in state.friends:
        f.stamina = _clamp(f.stamina + 4, 0, 100)

    # Birthday every 60 days so you feel yourself growing from 18 -> 19 -> 20
    if (state.day - 1) > 0 and (state.day - 1) % 60 == 0:
        state.player.age += 1
        for f in state.friends:
            f.age += 1
        msg = f"Birthday! {state.player.handle} turns {state.player.age}."
        notes.append(msg)
        state.journal.append(f"Day {state.day}: {msg}")

    # Weekly refresh every 7 days
    if (state.day - 1) % 7 == 0:
        # Refresh watched pro events so there's always fresh live esports to watch
        if all(ev.get("watched") for ev in state.live_events):
            state.live_events = _generate_live_events(rng, count=3)
            notes.append("New StrikeZone pro events are live!")
        else:
            # Replace watched slots with fresh fixtures
            fresh = _generate_live_events(rng, count=3)
            state.live_events = [
                fresh[i] if ev.get("watched") else ev
                for i, ev in enumerate(state.live_events)
            ]
        # Small weekly stream/stipend income if you have fans or a team
        if state.fans >= 50:
            sub_cash = min(400, state.fans // 2)
            state.cash += sub_cash
            notes.append(f"Weekly stream subs: +${sub_cash}.")

    return notes


def _simulate_fps_rounds(
    name_a: str,
    tag_a: str,
    star_a: str,
    pwr_a: float,
    name_b: str,
    tag_b: str,
    star_b: str,
    pwr_b: float,
    rng: random.Random,
) -> tuple[int, int, list[dict[str, Any]]]:
    score_a = 0
    score_b = 0
    rounds: list[dict[str, Any]] = []
    rnd = 0
    # MR12 -> first to 13, or overtime win-by-2 capped at 19
    while True:
        rnd += 1
        win_prob = 0.5 + max(-0.28, min(0.28, (pwr_a - pwr_b) * 0.015))
        a_wins = rng.random() < win_prob
        if a_wins:
            score_a += 1
            winner_tag = tag_a
            actor = star_a
            loser_tag = tag_b
        else:
            score_b += 1
            winner_tag = tag_b
            actor = star_b
            loser_tag = tag_a

        play_templates = [
            f"{actor} [{winner_tag}] opens A site with a crisp 3K entry!",
            f"{winner_tag} executes a textbook B-split — {loser_tag} forced to save.",
            f"{actor} [{winner_tag}] clutches a tense 1v2 post-plant on {rnd}!",
            f"{winner_tag} shuts down the mid push with clean crossfire utility.",
            f"Eco upset! {actor} [{winner_tag}] steals a rifle and flips the round.",
            f"Retake perfection — {winner_tag} defuses with 0.4s left on the clock!",
        ]
        rounds.append({
            "round": rnd,
            "score_a": score_a,
            "score_b": score_b,
            "winner": "a" if a_wins else "b",
            "text": rng.choice(play_templates),
        })

        if (score_a >= 13 or score_b >= 13) and abs(score_a - score_b) >= 2:
            break
        if score_a >= 16 or score_b >= 16:
            break

    return score_a, score_b, rounds


def play_practice_match(
    state: ProCareerState,
    use_stack: bool = False,
    rng: random.Random | None = None,
) -> tuple[bool, str, dict[str, Any] | None]:
    rng = rng or random.Random()
    p = state.player
    if p.stamina < 14:
        return False, "You're exhausted! Take a Rest day before queuing another match.", None

    stack = state.stack if use_stack else []
    map_name = rng.choice(FPS_MAPS)

    # Calculate lobby skill vs your effective power
    lobby_ovr = _clamp(round(40 + (p.mmr - 900) / 28) + rng.randint(-3, 3), 42, 86)
    fatigue_mult = 0.72 + 0.28 * (p.stamina / 100.0)
    morale_mult = 0.88 + 0.24 * (p.morale / 100.0)

    if stack:
        avg_friend = sum(f.overall for f in stack) / len(stack)
        avg_bond = sum(f.bond for f in stack) / len(stack)
        team_ovr = (p.overall + avg_friend * len(stack)) / (1 + len(stack))
        my_pwr = team_ovr * fatigue_mult * morale_mult + (avg_bond - 40) * 0.08 + len(stack) * 1.1
        mode_label = f"{len(stack) + 1}-Stack Ranked"
        my_tag = state.team["tag"] if state.team else "STK"
        my_name = state.team["name"] if state.team else f"{p.handle}'s Stack"
    else:
        my_pwr = p.overall * fatigue_mult * morale_mult
        mode_label = "Solo Practice Match"
        my_tag = "PUG"
        my_name = f"{p.handle}'s Lobby"

    opp_pwr = lobby_ovr + rng.uniform(-3.0, 3.0)
    my_score, opp_score, rounds = _simulate_fps_rounds(
        my_name, my_tag, p.handle, my_pwr, "Lobby Five", "OPP", "OppStar", opp_pwr, rng
    )
    won = my_score > opp_score
    total_rounds = my_score + opp_score

    # Personal individual performance statline
    perf_factor = max(0.65, min(1.55, (my_pwr - opp_pwr) * 0.025 + rng.uniform(0.82, 1.24)))
    kills = max(6, round(total_rounds * 0.78 * perf_factor))
    deaths = max(5, round(total_rounds * (0.64 if won else 0.78) / max(0.75, perf_factor * 0.92)))
    assists = rng.randint(2, max(3, total_rounds // 3))
    adr = _clamp(round(kills * 4.2 + assists * 1.5 + rng.randint(-6, 9)), 48, 128)
    rating = round(max(0.55, min(1.85, (kills / max(1, deaths)) * 0.62 + (adr / 100) * 0.48)), 2)

    # Apply progression
    p.matches_played += 1
    if won:
        p.matches_won += 1
    p.total_kills += kills
    p.total_deaths += deaths
    p.stamina = _clamp(p.stamina - 16, 0, 100)
    p.morale = _clamp(p.morale + (5 if won else -4), 10, 100)

    mmr_delta = (rng.randint(22, 34) if won else -rng.randint(14, 24)) + (4 if rating >= 1.2 else 0)
    old_rank = p.rank_name
    p.mmr = max(800, p.mmr + mmr_delta)
    new_rank = p.rank_name

    # Organic skill growth from playing
    gains: list[str] = []
    if p.overall < p.potential:
        if rating >= 1.10 or rng.random() < 0.55:
            p.aim = _clamp(p.aim + 1, 1, p.potential)
            gains.append("+1 AIM")
        if won or rng.random() < 0.45:
            p.sense = _clamp(p.sense + 1, 1, p.potential)
            gains.append("+1 SENSE")
        if stack or rng.random() < 0.40:
            p.teamwork = _clamp(p.teamwork + 1, 1, p.potential)
            gains.append("+1 TEAM")

    # Grow bond & stats with stack friends
    if stack:
        for f in stack:
            f.bond = _clamp(f.bond + (6 if won else 3), 0, 100)
            f.stamina = _clamp(f.stamina - 14, 0, 100)
            if f.overall < f.potential and rng.random() < 0.45:
                f.teamwork = _clamp(f.teamwork + 1, 1, f.potential)
            if f.overall < f.potential and won and rng.random() < 0.35:
                f.aim = _clamp(f.aim + 1, 1, f.potential)

    # Chance to meet a cool teammate in your lobby!
    met_player = None
    if len(state.recent_players) < 6 and rng.random() < 0.72:
        used = {p.handle.lower()} | {f.handle.lower() for f in state.friends} | {f.handle.lower() for f in state.recent_players}
        taken_roles = {p.role} | {f.role for f in state.stack}
        needed = [r for r in FPS_ROLES if r not in taken_roles]
        new_guy = _gen_friend(p.overall + rng.randint(-2, 4), used, needed or None, f"{map_name} PUG", rng)
        state.recent_players.insert(0, new_guy)
        state.recent_players = state.recent_players[:6]
        met_player = new_guy.to_dict()

    if won and rating >= 1.25:
        state.fans += rng.randint(2, 6)
        state.hype += 1

    # Pick 4 punchy highlights
    key_rounds = [rounds[0], rounds[len(rounds) // 3], rounds[(2 * len(rounds)) // 3], rounds[-1]]
    highlights = [f"R{r['round']} ({r['score_a']}-{r['score_b']}): {r['text']}" for r in key_rounds]

    match_dict = {
        "map_name": map_name,
        "mode": mode_label,
        "my_name": my_name,
        "my_tag": my_tag,
        "opp_name": "Lobby Five",
        "opp_tag": "OPP",
        "my_score": my_score,
        "opp_score": opp_score,
        "won": won,
        "kills": kills,
        "deaths": deaths,
        "assists": assists,
        "adr": adr,
        "rating": rating,
        "mmr_delta": mmr_delta,
        "new_mmr": p.mmr,
        "rank_name": new_rank,
        "growth_note": ", ".join(gains) if gains else "Match reps logged",
        "highlights": highlights,
        "met_player": met_player,
    }
    state.last_match = match_dict

    rank_note = f" Promoted to {new_rank}!" if new_rank != old_rank and mmr_delta > 0 else ""
    met_note = f" Met {met_player['handle']} ({met_player['role']}) in lobby!" if met_player else ""
    journal_line = (
        f"Day {state.day}: {mode_label} on {map_name} — {'W' if won else 'L'} {my_score}-{opp_score} "
        f"({kills}/{deaths}/{assists}, {rating} RTG).{rank_note}"
    )
    state.journal.append(journal_line)
    _advance_day(state, rng)

    msg = f"{'VICTORY' if won else 'DEFEAT'} {my_score}-{opp_score} on {map_name} · {kills}/{deaths}/{assists} ({rating} RTG).{rank_note}{met_note}"
    return True, msg, match_dict


def practice_grow(
    state: ProCareerState,
    kind: str,
    rng: random.Random | None = None,
) -> tuple[bool, str]:
    rng = rng or random.Random()
    p = state.player

    if kind == "aim_drill":
        if p.stamina < 12:
            return False, "Too tired for Aim Lab! Rest first."
        gain = 2 if p.aim < p.potential - 4 else 1
        p.aim = _clamp(p.aim + gain, 1, p.potential)
        p.stamina = _clamp(p.stamina - 12, 0, 100)
        msg = f"Aim Lab & Deathmatch complete: +{gain} AIM."
    elif kind == "vod_study":
        if p.stamina < 8:
            return False, "Too tired to focus on demos! Rest first."
        gain = 2 if p.sense < p.potential - 4 else 1
        p.sense = _clamp(p.sense + gain, 1, p.potential)
        p.stamina = _clamp(p.stamina - 8, 0, 100)
        msg = f"Pro Demo & Utility Review: +{gain} SENSE."
    elif kind == "retakes":
        if p.stamina < 10:
            return False, "Too tired for retake servers! Rest first."
        p.teamwork = _clamp(p.teamwork + 2, 1, p.potential)
        p.aim = _clamp(p.aim + 1, 1, p.potential)
        p.stamina = _clamp(p.stamina - 10, 0, 100)
        if state.stack:
            for f in state.stack:
                f.bond = _clamp(f.bond + 3, 0, 100)
                f.teamwork = _clamp(f.teamwork + 1, 1, f.potential)
        msg = "Retake servers & comms grind: +2 TEAM, +1 AIM" + (" (+Stack Bond)." if state.stack else ".")
    elif kind == "rest":
        p.stamina = _clamp(p.stamina + 38, 0, 100)
        p.morale = _clamp(p.morale + 12, 0, 100)
        for f in state.friends:
            f.stamina = _clamp(f.stamina + 25, 0, 100)
            f.morale = _clamp(f.morale + 6, 0, 100)
        msg = "Rest & reset day: +38 Stamina, +12 Morale."
    elif kind == "side_hustle":
        if p.stamina < 12:
            return False, "Too exhausted for a shift/stream! Rest first."
        earned = rng.randint(130, 210) + min(150, state.fans)
        fan_gain = rng.randint(4, 11)
        state.cash += earned
        state.fans += fan_gain
        p.stamina = _clamp(p.stamina - 12, 0, 100)
        p.morale = _clamp(p.morale - 2, 0, 100)
        msg = f"Part-time shift & late-night stream: +${earned}, +{fan_gain} Fans."
    elif kind == "team_scrim":
        if state.stage != "team" or not state.team:
            return False, "Start a team first to book 5v5 team scrims!"
        if p.stamina < 14:
            return False, "Squad is fatigued! Rest before scrimming."
        p.teamwork = _clamp(p.teamwork + 2, 1, p.potential)
        p.sense = _clamp(p.sense + 1, 1, p.potential)
        p.stamina = _clamp(p.stamina - 14, 0, 100)
        for f in state.stack:
            f.teamwork = _clamp(f.teamwork + 2, 1, f.potential)
            f.sense = _clamp(f.sense + 1, 1, f.potential)
            f.bond = _clamp(f.bond + 5, 0, 100)
            f.stamina = _clamp(f.stamina - 14, 0, 100)
        state.team["chemistry"] = _clamp(state.team["chemistry"] + 6, 0, 100)
        msg = "5v5 Team Scrim block complete: +2 TEAM, +1 SENSE for everyone, +6% Chemistry."
    else:
        return False, "Unknown practice activity."

    state.journal.append(f"Day {state.day}: {msg}")
    extra = _advance_day(state, rng)
    if extra:
        msg = f"{msg} {' '.join(extra)}"
    return True, msg


def scout_lfg_players(
    state: ProCareerState,
    rng: random.Random | None = None,
) -> tuple[bool, str]:
    rng = rng or random.Random()
    used = {state.player.handle.lower()} | {f.handle.lower() for f in state.friends}
    taken_roles = {state.player.role} | {f.role for f in state.stack}
    needed = [r for r in FPS_ROLES if r not in taken_roles]

    fresh: list[FriendProfile] = []
    for i in range(4):
        role_hint = [needed[i % len(needed)]] if needed and i < len(needed) else None
        p = _gen_friend(state.player.overall + rng.randint(-3, 5), used, role_hint, "StrikeZone Discord LFG", rng)
        used.add(p.handle.lower())
        fresh.append(p)
    state.recent_players = fresh
    return True, "Refreshed StrikeZone LFG & community lobbies — 4 players looking to queue."


def add_friend(state: ProCareerState, player_id: str) -> tuple[bool, str]:
    target = next((p for p in state.recent_players if p.id == player_id), None)
    if not target:
        return False, "Player not found in recent lobbies."
    if len(state.friends) >= 8:
        return False, "Friends list full (max 8). Remove someone first."
    state.recent_players = [p for p in state.recent_players if p.id != player_id]
    if len(state.stack) < 4:
        target.in_stack = True
    state.friends.append(target)
    state.journal.append(f"Day {state.day}: Added {target.handle} ({target.role}, OVR {target.overall}) as a friend.")
    stack_msg = " Added straight to your stack!" if target.in_stack else ""
    return True, f"Added {target.handle} ({target.role}) to Friends!{stack_msg}"


def toggle_friend_stack(state: ProCareerState, friend_id: str) -> tuple[bool, str]:
    f = next((x for x in state.friends if x.id == friend_id), None)
    if not f:
        return False, "Friend not found."
    if f.in_stack:
        if state.stage == "team" and len(state.stack) <= 4:
            return False, "Your active StrikeZone team needs 4 teammates! Add a replacement friend first."
        f.in_stack = False
        return True, f"Moved {f.handle} out of the active stack."
    if len(state.stack) >= 4:
        return False, "Your 5-stack is full (You + 4 friends). Bench a teammate first."
    f.in_stack = True
    return True, f"Invited {f.handle} into your 5-stack ({len(state.stack)}/4)."


def remove_friend(state: ProCareerState, friend_id: str) -> tuple[bool, str]:
    f = next((x for x in state.friends if x.id == friend_id), None)
    if not f:
        return False, "Friend not found."
    if f.in_stack and state.stage == "team":
        return False, "Can't remove a starting teammate while on an active team—swap them out first."
    state.friends = [x for x in state.friends if x.id != friend_id]
    return True, f"Removed {f.handle} from your friends list."


def start_team_from_stack(
    state: ProCareerState,
    team_name: str,
    team_tag: str,
    rng: random.Random | None = None,
) -> tuple[bool, str]:
    rng = rng or random.Random()
    if state.stage == "team" and state.team:
        return False, "You already founded your team!"
    if len(state.stack) < 4:
        return False, f"You need 4 friends in your stack to start a 5-man StrikeZone team ({len(state.stack)}/4)."

    clean_name = (team_name or f"{state.player.handle} Five").strip()[:28] or "Shibuya Five"
    clean_tag = "".join(c for c in (team_tag or clean_name[:3]).upper() if c.isalnum())[:4] or "SH5"
    avg_bond = round(sum(f.bond for f in state.stack) / len(state.stack))

    state.stage = "team"
    state.team = {
        "name": clean_name,
        "tag": clean_tag,
        "tactic_key": "balanced",
        "chemistry": _clamp(42 + avg_bond // 2, 45, 95),
        "tier": 1,
        "highest_tier_won": 0,
        "wins": 0,
        "losses": 0,
        "league_wins": 0,
        "league_losses": 0,
        "round_diff": 0,
        "points": 0,
        "matchday": 0,
        "rivals": _generate_rivals_for_tier(1, rng),
        "active_cup": None,
    }
    state.hype += 10
    state.fans += 25
    state.journal.append(
        f"Day {state.day}: Founded {clean_name} [{clean_tag}] with your 5-stack! Entered the Tier 1 Local Circuit."
    )
    return True, f"Founded {clean_name} [{clean_tag}]! Welcome to the StrikeZone Amateur Circuit."


def set_career_tactic(state: ProCareerState, tactic_key: str) -> tuple[bool, str]:
    if not state.team:
        return False, "Found your team first to set team tactics."
    if tactic_key not in TACTICS:
        return False, "Unknown tactic."
    state.team["tactic_key"] = tactic_key
    return True, f"Team playbook set to {TACTICS[tactic_key].name}."


def get_career_standings(state: ProCareerState) -> list[dict[str, Any]]:
    if not state.team:
        return []
    t = state.team
    roster_ovr = round((state.player.overall + sum(f.overall for f in state.stack)) / max(1, 1 + len(state.stack)))
    rows = [{
        "name": t["name"],
        "tag": t["tag"],
        "is_player": True,
        "ovr": roster_ovr,
        "wins": t["league_wins"],
        "losses": t["league_losses"],
        "round_diff": t["round_diff"],
        "points": t["points"],
    }]
    for r in t["rivals"]:
        rows.append({
            "name": r["name"],
            "tag": r["tag"],
            "is_player": False,
            "ovr": r["ovr"],
            "wins": r["wins"],
            "losses": r["losses"],
            "round_diff": r["round_diff"],
            "points": r["points"],
        })
    rows.sort(key=lambda x: (-x["points"], -x["round_diff"], -x["wins"], x["name"]))
    for idx, row in enumerate(rows, start=1):
        row["rank"] = idx
    return rows


def _team_effective_power(state: ProCareerState, opp_tactic: str) -> tuple[float, str]:
    t = state.team
    assert t is not None
    my_tac = TACTICS.get(t["tactic_key"], TACTICS["balanced"])
    all_members = [state.player, *state.stack]
    avg_ovr = sum(m.overall for m in all_members) / len(all_members)
    avg_sta = sum(m.stamina for m in all_members) / len(all_members)
    avg_mor = sum(m.morale for m in all_members) / len(all_members)
    chem_bonus = (t["chemistry"] - 55) * 0.14
    tac_bonus = 0.0
    note = f"{my_tac.name} vs {TACTICS.get(opp_tactic, TACTICS['balanced']).name}"
    if my_tac.counters == opp_tactic:
        tac_bonus = 5.5
        note += " (COUNTER EDGE!)"
    elif my_tac.countered_by == opp_tactic:
        tac_bonus = -5.0
        note += " (COUNTERED)"
    fatigue = 0.72 + 0.28 * (avg_sta / 100.0)
    morale = 0.88 + 0.24 * (avg_mor / 100.0)
    return avg_ovr * fatigue * morale + chem_bonus + tac_bonus, note


def play_team_matchday(
    state: ProCareerState,
    rng: random.Random | None = None,
) -> tuple[bool, str, dict[str, Any] | None]:
    rng = rng or random.Random()
    if state.stage != "team" or not state.team:
        return False, "Found your 5-man team first to play league matchdays!", None
    if state.player.stamina < 16:
        return False, "You're too fatigued for an official matchday! Rest first.", None

    t = state.team
    rivals = t["rivals"]
    opp = rivals[t["matchday"] % len(rivals)]
    map_name = rng.choice(FPS_MAPS)

    my_pwr, tac_note = _team_effective_power(state, opp["tactic_key"])
    opp_pwr = opp["ovr"] + rng.uniform(-2.5, 2.5)
    my_score, opp_score, rounds = _simulate_fps_rounds(
        t["name"], t["tag"], state.player.handle, my_pwr,
        opp["name"], opp["tag"], f"{opp['tag']}Star", opp_pwr, rng,
    )
    won = my_score > opp_score
    diff = my_score - opp_score

    # Update league table
    t["matchday"] += 1
    if won:
        t["wins"] += 1
        t["league_wins"] += 1
        t["points"] += 3
        opp["losses"] += 1
    else:
        t["losses"] += 1
        t["league_losses"] += 1
        opp["wins"] += 1
        opp["points"] += 3
    t["round_diff"] += diff
    opp["round_diff"] -= diff

    # Simulate other league matches
    others = [r for r in rivals if r["id"] != opp["id"]]
    rng.shuffle(others)
    for i in range(0, len(others) - 1, 2):
        a, b = others[i], others[i + 1]
        a_win = rng.random() < (0.5 + (a["ovr"] - b["ovr"]) * 0.02)
        margin = rng.randint(2, 7)
        if a_win:
            a["wins"] += 1; a["points"] += 3; a["round_diff"] += margin
            b["losses"] += 1; b["round_diff"] -= margin
        else:
            b["wins"] += 1; b["points"] += 3; b["round_diff"] += margin
            a["losses"] += 1; a["round_diff"] -= margin

    # Personal & stack growth
    p = state.player
    total_rounds = my_score + opp_score
    perf = max(0.7, min(1.5, (my_pwr - opp_pwr) * 0.02 + rng.uniform(0.85, 1.22)))
    kills = max(7, round(total_rounds * 0.78 * perf))
    deaths = max(5, round(total_rounds * (0.62 if won else 0.78) / max(0.75, perf * 0.92)))
    assists = rng.randint(3, max(4, total_rounds // 3))
    adr = _clamp(round(kills * 4.2 + assists * 1.4), 52, 130)
    rating = round(max(0.6, min(1.85, (kills / max(1, deaths)) * 0.62 + (adr / 100) * 0.48)), 2)

    p.matches_played += 1
    if won:
        p.matches_won += 1
    p.total_kills += kills
    p.total_deaths += deaths
    p.stamina = _clamp(p.stamina - 16, 0, 100)
    p.morale = _clamp(p.morale + (6 if won else -5), 10, 100)
    if p.overall < p.potential:
        p.sense = _clamp(p.sense + 1, 1, p.potential)
        if won:
            p.aim = _clamp(p.aim + 1, 1, p.potential)

    for f in state.stack:
        f.stamina = _clamp(f.stamina - 15, 0, 100)
        f.bond = _clamp(f.bond + (4 if won else 1), 0, 100)
        if f.overall < f.potential and rng.random() < 0.55:
            f.sense = _clamp(f.sense + 1, 1, f.potential)

    t["chemistry"] = _clamp(t["chemistry"] + (3 if won else -1), 20, 100)
    if won:
        prize = 80 * t["tier"]
        state.cash += prize
        state.fans += rng.randint(5, 14) * t["tier"]
        state.hype += 2

    split_note = ""
    if t["matchday"] >= 7:
        standings = get_career_standings(state)
        my_rank = next(r["rank"] for r in standings if r["is_player"])
        payout = max(150, (9 - my_rank) * 140 * t["tier"])
        state.cash += payout
        split_note = f" Split complete (#{my_rank} finish, +${payout} prize)!"
        t["matchday"] = 0
        t["league_wins"] = 0
        t["league_losses"] = 0
        t["round_diff"] = 0
        t["points"] = 0
        for r in t["rivals"]:
            r["wins"] = r["losses"] = r["round_diff"] = r["points"] = 0

    key_rounds = [rounds[0], rounds[len(rounds) // 3], rounds[(2 * len(rounds)) // 3], rounds[-1]]
    match_dict = {
        "map_name": map_name,
        "mode": f"Tier {t['tier']} League",
        "my_name": t["name"],
        "my_tag": t["tag"],
        "opp_name": opp["name"],
        "opp_tag": opp["tag"],
        "my_score": my_score,
        "opp_score": opp_score,
        "won": won,
        "kills": kills,
        "deaths": deaths,
        "assists": assists,
        "adr": adr,
        "rating": rating,
        "mmr_delta": 0,
        "new_mmr": p.mmr,
        "rank_name": p.rank_name,
        "growth_note": tac_note,
        "highlights": [f"R{r['round']} ({r['score_a']}-{r['score_b']}): {r['text']}" for r in key_rounds],
        "met_player": None,
    }
    state.last_match = match_dict
    state.journal.append(
        f"Day {state.day}: League vs {opp['name']} [{opp['tag']}] — {'W' if won else 'L'} {my_score}-{opp_score}.{split_note}"
    )
    _advance_day(state, rng)
    return True, f"{'WIN' if won else 'LOSS'} {my_score}-{opp_score} vs {opp['name']}!{split_note}", match_dict


def start_career_cup(state: ProCareerState, tier: int, rng: random.Random | None = None) -> tuple[bool, str]:
    rng = rng or random.Random()
    if state.stage != "team" or not state.team:
        return False, "Found your 5-man team first to enter Championship Cups!"
    t = state.team
    if t.get("active_cup"):
        return False, "Finish or close your active Cup bracket first."
    if tier not in TOURNAMENT_TIERS or tier > t["tier"]:
        return False, f"Tier {tier} Cup is locked. Win Tier {t['tier']} first!"
    spec = TOURNAMENT_TIERS[tier]
    # Scale entry fee cleanly for personal/amateur economy
    entry = 100 * tier
    prize = 600 * (tier ** 2)
    if state.cash < entry:
        return False, f"Need ${entry} entry fee to register for {spec.name}."
    state.cash -= entry

    rivals = list(t["rivals"])
    rng.shuffle(rivals)
    round_names = ("Quarterfinal", "Semifinal", "Grand Final")
    rounds = []
    for idx, rname in enumerate(round_names):
        base_r = rivals[idx % len(rivals)]
        rounds.append({
            "round_name": rname,
            "opponent": {
                "name": base_r["name"],
                "tag": base_r["tag"],
                "ovr": base_r["ovr"] + idx * 2,
                "tactic_key": base_r["tactic_key"],
            },
            "result": None,
        })

    t["active_cup"] = {
        "tier": tier,
        "name": spec.name,
        "prize_pool": prize,
        "round_index": 0,
        "rounds": rounds,
        "eliminated": False,
        "champion": False,
        "outcome_message": "",
    }
    state.journal.append(f"Day {state.day}: Entered {spec.name} (Tier {tier}, ${prize:,} prize).")
    return True, f"Registered {t['name']} for {spec.name}!"


def play_career_cup_match(
    state: ProCareerState,
    rng: random.Random | None = None,
) -> tuple[bool, str, dict[str, Any] | None]:
    rng = rng or random.Random()
    if not state.team or not state.team.get("active_cup"):
        return False, "No active Cup bracket.", None
    t = state.team
    cup = t["active_cup"]
    if cup["eliminated"] or cup["champion"]:
        return False, "Cup is finished — close the bracket.", None

    cur = cup["rounds"][cup["round_index"]]
    opp = cur["opponent"]
    map_name = rng.choice(FPS_MAPS)
    my_pwr, tac_note = _team_effective_power(state, opp["tactic_key"])
    my_score, opp_score, rounds = _simulate_fps_rounds(
        t["name"], t["tag"], state.player.handle, my_pwr,
        opp["name"], opp["tag"], f"{opp['tag']}Ace", opp["ovr"] + rng.uniform(-2.0, 2.5), rng,
    )
    won = my_score > opp_score
    cur["result"] = {"won": won, "my_score": my_score, "opp_score": opp_score, "map_name": map_name}

    state.player.stamina = _clamp(state.player.stamina - 16, 0, 100)
    state.player.morale = _clamp(state.player.morale + (8 if won else -7), 10, 100)
    for f in state.stack:
        f.stamina = _clamp(f.stamina - 14, 0, 100)

    if won:
        t["wins"] += 1
        cup["round_index"] += 1
        if cup["round_index"] >= len(cup["rounds"]):
            cup["champion"] = True
            prize = cup["prize_pool"]
            state.cash += prize
            state.hype += 15 * cup["tier"]
            state.fans += 45 * cup["tier"]
            t["highest_tier_won"] = max(t["highest_tier_won"], cup["tier"])
            trophy = f"T{cup['tier']} {cup['name']}"
            state.trophies.append(trophy)
            promo_msg = ""
            if cup["tier"] == t["tier"] and t["tier"] < 4:
                t["tier"] += 1
                t["rivals"] = _generate_rivals_for_tier(t["tier"], rng)
                t["matchday"] = t["league_wins"] = t["league_losses"] = t["round_diff"] = t["points"] = 0
                promo_msg = f" Promoted to Tier {t['tier']}!"
            cup["outcome_message"] = f"CHAMPIONS! Won {cup['name']} (+${prize:,}).{promo_msg}"
            state.journal.append(f"Day {state.day}: {cup['outcome_message']}")
    else:
        t["losses"] += 1
        cup["eliminated"] = True
        cup["outcome_message"] = f"Eliminated in {cur['round_name']} by {opp['name']} ({my_score}-{opp_score})."
        state.journal.append(f"Day {state.day}: {cup['outcome_message']}")

    key_rounds = [rounds[0], rounds[len(rounds) // 3], rounds[(2 * len(rounds)) // 3], rounds[-1]]
    match_dict = {
        "map_name": map_name,
        "mode": f"{cup['name']} · {cur['round_name']}",
        "my_name": t["name"],
        "my_tag": t["tag"],
        "opp_name": opp["name"],
        "opp_tag": opp["tag"],
        "my_score": my_score,
        "opp_score": opp_score,
        "won": won,
        "kills": rng.randint(14, 28),
        "deaths": rng.randint(10, 21),
        "assists": rng.randint(3, 9),
        "adr": rng.randint(72, 112),
        "rating": round(rng.uniform(1.05, 1.45) if won else rng.uniform(0.75, 1.05), 2),
        "mmr_delta": 0,
        "new_mmr": state.player.mmr,
        "rank_name": state.player.rank_name,
        "growth_note": tac_note,
        "highlights": [f"R{r['round']} ({r['score_a']}-{r['score_b']}): {r['text']}" for r in key_rounds],
        "met_player": None,
    }
    state.last_match = match_dict
    _advance_day(state, rng)
    return True, cup["outcome_message"] or f"Won {cur['round_name']} {my_score}-{opp_score}!", match_dict


def close_career_cup(state: ProCareerState) -> tuple[bool, str]:
    if not state.team or not state.team.get("active_cup"):
        return False, "No active cup to close."
    state.team["active_cup"] = None
    return True, "Bracket closed."


def watch_live_event(
    state: ProCareerState,
    event_id: str,
    attend_lan: bool = False,
    pick_side: str = "a",
    rng: random.Random | None = None,
) -> tuple[bool, str, dict[str, Any] | None]:
    rng = rng or random.Random()
    ev = next((e for e in state.live_events if e["id"] == event_id), None)
    if not ev:
        return False, "Live event not found.", None
    if ev.get("watched"):
        return False, "You already watched this match! Check another live fixture.", None

    ticket = ev["ticket_cost"] if attend_lan else 0
    if ticket > 0 and state.cash < ticket:
        return False, f"Need ${ticket} for an arena ticket — or watch the livestream for free!", None
    state.cash -= ticket

    ta = ev["team_a"]
    tb = ev["team_b"]
    score_a, score_b, rounds = _simulate_fps_rounds(
        ta["name"], ta["tag"], ta["star"], ta["ovr"] + rng.uniform(-3.0, 3.0),
        tb["name"], tb["tag"], tb["star"], tb["ovr"] + rng.uniform(-3.0, 3.0),
        rng,
    )
    winner = "a" if score_a > score_b else "b"
    win_team = ta if winner == "a" else tb
    picked_correct = (pick_side == winner)

    # Rewards from studying pros & soaking up LAN energy
    p = state.player
    sense_gain = 2 if attend_lan else 1
    morale_gain = (12 if attend_lan else 6) + (4 if picked_correct else 0)
    hype_gain = 3 if attend_lan else 1
    p.sense = _clamp(p.sense + sense_gain, 1, p.potential)
    p.morale = _clamp(p.morale + morale_gain, 0, 100)
    p.stamina = _clamp(p.stamina + 8, 0, 100)
    state.hype += hype_gain
    state.events_watched += 1

    # Attending a LAN lets you meet an ambitious local player in the crowd!
    met_fan = None
    if attend_lan and len(state.recent_players) < 6:
        used = {p.handle.lower()} | {f.handle.lower() for f in state.friends} | {f.handle.lower() for f in state.recent_players}
        taken_roles = {p.role} | {f.role for f in state.stack}
        needed = [r for r in FPS_ROLES if r not in taken_roles]
        new_p = _gen_friend(p.overall + rng.randint(1, 6), used, needed or None, f"{ev['event_name']} Arena", rng)
        state.recent_players.insert(0, new_p)
        state.recent_players = state.recent_players[:6]
        met_fan = new_p.to_dict()

    takeaway = (
        f"Studied {win_team['star']}'s ({win_team['star_role']}) positioning: "
        f"+{sense_gain} SENSE, +{morale_gain} Morale"
        + (f", met {met_fan['handle']} in the arena!" if met_fan else ".")
    )

    result = {
        "event_id": ev["id"],
        "event_name": ev["event_name"],
        "stage": ev["stage"],
        "map_name": ev["map_name"],
        "team_a": ta,
        "team_b": tb,
        "score_a": score_a,
        "score_b": score_b,
        "winner": winner,
        "winner_name": win_team["name"],
        "winner_tag": win_team["tag"],
        "mvp": win_team["star"],
        "attend_lan": attend_lan,
        "pick_side": pick_side,
        "picked_correct": picked_correct,
        "rounds": rounds,
        "takeaway": takeaway,
        "met_player": met_fan,
    }
    ev["watched"] = True
    ev["result"] = result
    state.last_watched_event = result

    mode_str = "Attended LAN" if attend_lan else "Watched stream"
    state.journal.append(
        f"Day {state.day}: {mode_str} — {ev['event_name']} ({ta['tag']} {score_a}-{score_b} {tb['tag']}). {takeaway}"
    )
    _advance_day(state, rng)
    return True, f"Tuned into {ev['event_name']}: {ta['tag']} vs {tb['tag']}!", result


def save_pro_career(state: ProCareerState, path: Path = DEFAULT_CAREER_SAVE_PATH) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(state.to_dict(), indent=2), encoding="utf-8")
    return path


def load_pro_career(path: Path = DEFAULT_CAREER_SAVE_PATH) -> ProCareerState | None:
    if not path.exists():
        return None
    data = json.loads(path.read_text(encoding="utf-8"))
    return ProCareerState.from_dict(data)
