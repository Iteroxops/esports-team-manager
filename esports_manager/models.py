from __future__ import annotations

from dataclasses import dataclass, field, asdict
from typing import Any


ROLES = ("IGL", "Entry", "Support", "Carry", "Flex")


@dataclass
class Player:
    id: str
    handle: str
    role: str
    mechanics: int       # 1-100: raw aim / execution
    game_sense: int      # 1-100: macro / decision-making
    teamwork: int        # 1-100: synergy / comms
    stamina: int = 100   # 0-100: drops with matches/training, recovers on rest
    morale: int = 75     # 0-100: rises with wins, drops with losses
    salary: int = 500    # weekly upkeep in $
    signing_fee: int = 1000
    age: int = 19

    @property
    def overall(self) -> int:
        return round(self.mechanics * 0.40 + self.game_sense * 0.35 + self.teamwork * 0.25)

    @property
    def effective_rating(self) -> float:
        fatigue_factor = 0.65 + 0.35 * (max(0, min(100, self.stamina)) / 100.0)
        morale_factor = 0.85 + 0.30 * (max(0, min(100, self.morale)) / 100.0)
        return self.overall * fatigue_factor * morale_factor

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Player":
        return cls(**data)


@dataclass
class Tactic:
    key: str
    name: str
    description: str
    mechanics_weight: float
    game_sense_weight: float
    teamwork_weight: float
    counters: str       # tactic key this beats
    countered_by: str   # tactic key that beats this
    stamina_cost: int   # extra stamina drain per match


@dataclass
class Team:
    name: str
    tag: str
    roster: list[Player] = field(default_factory=list)
    tactic_key: str = "balanced"
    chemistry: int = 55  # 0-100: grows via scrims & wins, drops on roster churn

    @property
    def average_overall(self) -> int:
        if not self.roster:
            return 0
        return round(sum(p.overall for p in self.roster) / len(self.roster))

    @property
    def weekly_payroll(self) -> int:
        return sum(p.salary for p in self.roster)

    def role_coverage_bonus(self) -> float:
        unique_roles = {p.role for p in self.roster}
        # Reward having distinct roles covered (up to 5 roles)
        return 1.0 + (len(unique_roles) - 3) * 0.025

    def to_dict(self) -> dict[str, Any]:
        return {
            "name": self.name,
            "tag": self.tag,
            "roster": [p.to_dict() for p in self.roster],
            "tactic_key": self.tactic_key,
            "chemistry": self.chemistry,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Team":
        return cls(
            name=data["name"],
            tag=data["tag"],
            roster=[Player.from_dict(p) for p in data["roster"]],
            tactic_key=data.get("tactic_key", "balanced"),
            chemistry=data.get("chemistry", 55),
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
    rounds_to_win: int = 3  # Quarterfinal -> Semifinal -> Final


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


@dataclass
class GameState:
    team: Team
    budget: int = 6000
    reputation: int = 10
    week: int = 1
    current_tier: int = 1
    highest_tier_won: int = 0
    wins: int = 0
    losses: int = 0
    free_agents: list[Player] = field(default_factory=list)
    history: list[str] = field(default_factory=list)
    championships: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "team": self.team.to_dict(),
            "budget": self.budget,
            "reputation": self.reputation,
            "week": self.week,
            "current_tier": self.current_tier,
            "highest_tier_won": self.highest_tier_won,
            "wins": self.wins,
            "losses": self.losses,
            "free_agents": [p.to_dict() for p in self.free_agents],
            "history": list(self.history),
            "championships": list(self.championships),
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "GameState":
        return cls(
            team=Team.from_dict(data["team"]),
            budget=data["budget"],
            reputation=data["reputation"],
            week=data["week"],
            current_tier=data["current_tier"],
            highest_tier_won=data.get("highest_tier_won", 0),
            wins=data.get("wins", 0),
            losses=data.get("losses", 0),
            free_agents=[Player.from_dict(p) for p in data.get("free_agents", [])],
            history=list(data.get("history", [])),
            championships=list(data.get("championships", [])),
        )
