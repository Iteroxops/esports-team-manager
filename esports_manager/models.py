from __future__ import annotations

from dataclasses import dataclass, field, asdict
from typing import Any


@dataclass
class GameTitleSpec:
    key: str
    name: str
    genre: str
    roster_size: int
    roles: tuple[str, ...]
    unlock_cost: int
    unlock_rep: int
    win_target: int        # e.g., 13 rounds for FPS, 2 maps for MOBA Bo3, 3 rounds for Arena
    score_unit: str        # "rounds", "maps", "sets"
    description: str


@dataclass
class Player:
    id: str
    handle: str
    role: str
    mechanics: int         # 1-99
    game_sense: int        # 1-99
    teamwork: int          # 1-99
    potential: int = 75    # 40-99 ceiling for youth growth
    age: int = 19
    stamina: int = 100     # 0-100
    morale: int = 75       # 0-100
    salary: int = 300      # weekly upkeep
    signing_fee: int = 900
    buyout_fee: int = 2500
    contract_weeks: int = 16
    is_starter: bool = True
    is_academy: bool = False

    @property
    def overall(self) -> int:
        return round(self.mechanics * 0.40 + self.game_sense * 0.35 + self.teamwork * 0.25)

    @property
    def effective_rating(self) -> float:
        fatigue_factor = 0.65 + 0.35 * (max(0, min(100, self.stamina)) / 100.0)
        morale_factor = 0.85 + 0.30 * (max(0, min(100, self.morale)) / 100.0)
        return self.overall * fatigue_factor * morale_factor

    def to_dict(self) -> dict[str, Any]:
        d = asdict(self)
        d["overall"] = self.overall
        return d

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Player":
        clean = {k: v for k, v in data.items() if k != "overall"}
        return cls(**clean)


@dataclass
class StaffMember:
    id: str
    name: str
    role: str              # "coach" | "analyst" | "scout"
    level: int             # 1-5
    salary: int
    hiring_fee: int
    specialty: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "StaffMember":
        return cls(**data)


@dataclass
class Tactic:
    key: str
    name: str
    description: str
    mechanics_weight: float
    game_sense_weight: float
    teamwork_weight: float
    counters: str
    countered_by: str
    stamina_cost: int


@dataclass
class RivalTeam:
    id: str
    name: str
    tag: str
    tier: int
    roster: list[Player] = field(default_factory=list)
    tactic_key: str = "balanced"
    chemistry: int = 68
    wins: int = 0
    losses: int = 0
    round_diff: int = 0
    points: int = 0

    @property
    def average_overall(self) -> int:
        starters = [p for p in self.roster if p.is_starter] or self.roster
        if not starters:
            return 0
        return round(sum(p.overall for p in starters) / len(starters))

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "tag": self.tag,
            "tier": self.tier,
            "roster": [p.to_dict() for p in self.roster],
            "tactic_key": self.tactic_key,
            "chemistry": self.chemistry,
            "wins": self.wins,
            "losses": self.losses,
            "round_diff": self.round_diff,
            "points": self.points,
            "average_overall": self.average_overall,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "RivalTeam":
        return cls(
            id=data["id"],
            name=data["name"],
            tag=data["tag"],
            tier=data["tier"],
            roster=[Player.from_dict(p) for p in data.get("roster", [])],
            tactic_key=data.get("tactic_key", "balanced"),
            chemistry=data.get("chemistry", 68),
            wins=data.get("wins", 0),
            losses=data.get("losses", 0),
            round_diff=data.get("round_diff", 0),
            points=data.get("points", 0),
        )


@dataclass
class MatchResult:
    opponent_name: str
    opponent_tag: str
    opponent_tactic: str
    player_score: int
    opponent_score: int
    won: bool
    mvp_handle: str
    highlights: list[str]
    tactical_note: str
    score_unit: str = "rounds"
    context: str = "League"

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "MatchResult":
        return cls(**data)


@dataclass
class TournamentBracketState:
    tier: int
    name: str
    entry_fee: int
    prize_pool: int
    round_index: int = 0   # 0=QF, 1=SF, 2=Final, 3=Finished
    rounds: list[dict[str, Any]] = field(default_factory=list)
    eliminated: bool = False
    champion: bool = False
    outcome_message: str = ""

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "TournamentBracketState":
        return cls(**data)


@dataclass
class Division:
    title_key: str
    roster: list[Player] = field(default_factory=list)
    academy: list[Player] = field(default_factory=list)
    staff: list[StaffMember] = field(default_factory=list)
    tactic_key: str = "balanced"
    chemistry: int = 58
    current_tier: int = 1
    highest_tier_won: int = 0
    wins: int = 0
    losses: int = 0
    league_wins: int = 0
    league_losses: int = 0
    league_round_diff: int = 0
    league_points: int = 0
    season_matchday: int = 0
    rivals: list[RivalTeam] = field(default_factory=list)
    free_agents: list[Player] = field(default_factory=list)
    staff_market: list[StaffMember] = field(default_factory=list)
    active_tournament: TournamentBracketState | None = None
    last_match: MatchResult | None = None

    @property
    def starters(self) -> list[Player]:
        return [p for p in self.roster if p.is_starter]

    @property
    def bench(self) -> list[Player]:
        return [p for p in self.roster if not p.is_starter]

    @property
    def average_overall(self) -> int:
        active = self.starters or self.roster
        if not active:
            return 0
        return round(sum(p.overall for p in active) / len(active))

    @property
    def weekly_payroll(self) -> int:
        p_sum = sum(p.salary for p in self.roster)
        a_sum = sum(p.salary for p in self.academy)
        s_sum = sum(s.salary for s in self.staff)
        return p_sum + a_sum + s_sum

    def staff_level(self, role: str) -> int:
        levels = [s.level for s in self.staff if s.role == role]
        return max(levels) if levels else 0

    def role_coverage_bonus(self, required_size: int) -> float:
        unique_roles = {p.role for p in self.starters}
        target = max(2, required_size - 1)
        return 1.0 + (len(unique_roles) - target) * 0.025

    def to_dict(self) -> dict[str, Any]:
        return {
            "title_key": self.title_key,
            "roster": [p.to_dict() for p in self.roster],
            "academy": [p.to_dict() for p in self.academy],
            "staff": [s.to_dict() for s in self.staff],
            "tactic_key": self.tactic_key,
            "chemistry": self.chemistry,
            "current_tier": self.current_tier,
            "highest_tier_won": self.highest_tier_won,
            "wins": self.wins,
            "losses": self.losses,
            "league_wins": self.league_wins,
            "league_losses": self.league_losses,
            "league_round_diff": self.league_round_diff,
            "league_points": self.league_points,
            "season_matchday": self.season_matchday,
            "rivals": [r.to_dict() for r in self.rivals],
            "free_agents": [p.to_dict() for p in self.free_agents],
            "staff_market": [s.to_dict() for s in self.staff_market],
            "active_tournament": self.active_tournament.to_dict() if self.active_tournament else None,
            "last_match": self.last_match.to_dict() if self.last_match else None,
            "average_overall": self.average_overall,
            "weekly_payroll": self.weekly_payroll,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Division":
        return cls(
            title_key=data["title_key"],
            roster=[Player.from_dict(p) for p in data.get("roster", [])],
            academy=[Player.from_dict(p) for p in data.get("academy", [])],
            staff=[StaffMember.from_dict(s) for s in data.get("staff", [])],
            tactic_key=data.get("tactic_key", "balanced"),
            chemistry=data.get("chemistry", 58),
            current_tier=data.get("current_tier", 1),
            highest_tier_won=data.get("highest_tier_won", 0),
            wins=data.get("wins", 0),
            losses=data.get("losses", 0),
            league_wins=data.get("league_wins", 0),
            league_losses=data.get("league_losses", 0),
            league_round_diff=data.get("league_round_diff", 0),
            league_points=data.get("league_points", 0),
            season_matchday=data.get("season_matchday", 0),
            rivals=[RivalTeam.from_dict(r) for r in data.get("rivals", [])],
            free_agents=[Player.from_dict(p) for p in data.get("free_agents", [])],
            staff_market=[StaffMember.from_dict(s) for s in data.get("staff_market", [])],
            active_tournament=(
                TournamentBracketState.from_dict(data["active_tournament"])
                if data.get("active_tournament")
                else None
            ),
            last_match=(
                MatchResult.from_dict(data["last_match"])
                if data.get("last_match")
                else None
            ),
        )


@dataclass
class TournamentTier:
    tier: int
    name: str
    subtitle: str
    entry_fee: int
    prize_pool: int
    reputation_reward: int
    opponent_rating_range: tuple[int, int]
    rounds_to_win: int = 3


@dataclass
class GameState:
    org_name: str
    org_tag: str
    divisions: dict[str, Division] = field(default_factory=dict)
    active_title: str = "strikezone"
    budget: int = 8000
    reputation: int = 12
    week: int = 1
    season: int = 1
    finance_history: list[dict[str, int]] = field(default_factory=list)
    history: list[str] = field(default_factory=list)
    championships: list[str] = field(default_factory=list)

    @property
    def current_division(self) -> Division:
        return self.divisions[self.active_title]

    @property
    def total_weekly_payroll(self) -> int:
        return sum(d.weekly_payroll for d in self.divisions.values())

    @property
    def total_wins(self) -> int:
        return sum(d.wins for d in self.divisions.values())

    @property
    def total_losses(self) -> int:
        return sum(d.losses for d in self.divisions.values())

    def to_dict(self) -> dict[str, Any]:
        return {
            "org_name": self.org_name,
            "org_tag": self.org_tag,
            "divisions": {k: v.to_dict() for k, v in self.divisions.items()},
            "active_title": self.active_title,
            "budget": self.budget,
            "reputation": self.reputation,
            "week": self.week,
            "season": self.season,
            "finance_history": list(self.finance_history),
            "history": list(self.history),
            "championships": list(self.championships),
            "total_weekly_payroll": self.total_weekly_payroll,
            "total_wins": self.total_wins,
            "total_losses": self.total_losses,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "GameState":
        return cls(
            org_name=data["org_name"],
            org_tag=data["org_tag"],
            divisions={k: Division.from_dict(v) for k, v in data["divisions"].items()},
            active_title=data["active_title"],
            budget=data["budget"],
            reputation=data["reputation"],
            week=data["week"],
            season=data.get("season", 1),
            finance_history=list(data.get("finance_history", [])),
            history=list(data.get("history", [])),
            championships=list(data.get("championships", [])),
        )
