from __future__ import annotations

import json
from pathlib import Path

from .models import GameState


DEFAULT_SAVE_PATH = Path("saves") / "savegame.json"


def save_game(state: GameState, path: Path = DEFAULT_SAVE_PATH) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(state.to_dict(), indent=2), encoding="utf-8")
    return path


def load_game(path: Path = DEFAULT_SAVE_PATH) -> GameState | None:
    if not path.exists():
        return None
    data = json.loads(path.read_text(encoding="utf-8"))
    return GameState.from_dict(data)
