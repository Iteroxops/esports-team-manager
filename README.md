# Esports Team Manager

A multi-title, Football-Manager-style esports organization simulator with a **dark-mode Local Web Dashboard** and optional **CLI mode** — built in Python 3 with zero external dependencies.

## Quick Start

Requires Python 3.10+.

### Local Web UI (Recommended)
```bash
python web.py
```
Opens the dark-mode command center at `http://127.0.0.1:8080`.

### Classic Terminal CLI
```bash
python main.py
```

## Features (v0.2.0)

- **Multi-Title Esports Organization**:
  - Start in **StrikeZone** (5v5 Tactical FPS), **Aether Arena** (5v5 MOBA), or **Apex Circuit** (3v3 Arena Battler), then expand your org into all 3 titles under one shared budget & reputation.
- **Deep Football-Manager Systems**:
  - **Contracts, Aging & Potential**: Manage contract lengths, renew expiring stars, develop young talent toward their potential ceiling, and plan for veteran aging/retirement.
  - **Youth Academy**: Hold youth trials for 16–18 year-old prospects, develop them passively each week, and promote them to the main roster.
  - **Staff Hiring**: Hire and upgrade division **Head Coaches** (training & growth), **Tactical Analysts** (counterplay edge), and **Head Scouts** (better free agents & youth).
  - **Transfer Market & Rival Buyouts**: Sign free agents or trigger buyout clauses to poach players directly from persistent rival organizations.
- **Persistent Leagues & Tier Championships**:
  - Compete in an 8-team persistent league per division with weekly matchdays, standings, and split payouts.
  - Enter interactive **Tier Championship Cups** (`Local LAN Cup` → `Regional Open` → `National Championship` → `International Masters`) with visual brackets and mid-bracket tactical adjustments.
- **Dark-Mode Web Dashboard**:
  - Division switcher, SVG budget trend chart, live play-by-play Match Center, interactive roster/bench controls, visual tournament brackets, and automatic JSON saves (`saves/savegame.json`).

## Running Tests

```bash
python -m unittest discover -s tests -v
```
