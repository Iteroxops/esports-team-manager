# Esports Team Manager

A text-based esports management game built in Python (zero external dependencies). Found your own organization, manage your 5-player roster, adapt tactics against opponents, train and balance stamina, and climb from **Local LAN Cups** all the way to the **International Masters**.

## Quick Start

Requires Python 3.10+.

```bash
python main.py
```

## Current MVP Features (v0.1.0)

- **Team Creation**: Name your organization and tag; start with a 5-player roster across core roles (`IGL`, `Entry`, `Support`, `Carry`, `Flex`).
- **Roster & Free-Agent Market**: Inspect player stats (`Mechanics`, `Game Sense`, `Teamwork`, `Stamina`, `Morale`, `Salary`), scout fresh markets, and swap players in/out (with team chemistry trade-offs).
- **Tactics & Counterplay**: Switch between 4 playstyles (`Hyper-Aggressive Rush`, `Map Control & Macro`, `Counter-Punch & Turtle`, `Balanced Default`) with stat weighting and rock-paper-scissors matchup bonuses.
- **Weekly Management Loop**: Run Mechanics Bootcamps, VOD Reviews, Team Scrims, Rest Weeks, or Sponsor Streams while managing weekly payroll and reputation.
- **4-Tier Competitive Ladder**:
  1. Local LAN Cup
  2. Regional Open
  3. National Championship
  4. International Masters
- **Match Simulation**: First-to-13 round simulation with scouting reports, mid-bracket tactic adjustments, play-by-play highlights, and match MVPs.
- **Save / Load**: Automatic JSON save support (`saves/savegame.json`).

## Running Tests

```bash
python -m unittest discover -s tests -v
```
