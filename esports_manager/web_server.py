from __future__ import annotations

import json
import mimetypes
from dataclasses import asdict
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

from .data import GAME_TITLES, TACTICS, TOURNAMENT_TIERS
from .engine import (
    buyout_rival_player,
    clear_finished_tournament,
    create_new_game,
    fire_staff,
    get_league_standings,
    hire_staff,
    launch_division,
    perform_weekly_action,
    play_league_matchday,
    play_next_tournament_match,
    promote_academy_player,
    refresh_market,
    release_academy_player,
    release_player,
    renew_contract,
    scout_youth,
    set_tactic,
    sign_free_agent,
    start_tournament,
    switch_division,
    toggle_starter,
)
from .models import GameState
from .pro_career import (
    DEFAULT_CAREER_SAVE_PATH,
    FPS_ROLES,
    PLAYER_TRAITS,
    ProCareerState,
    add_friend,
    close_career_cup,
    create_pro_career,
    get_career_standings,
    load_pro_career,
    play_career_cup_match,
    play_practice_match,
    play_team_matchday,
    practice_grow,
    remove_friend,
    save_pro_career,
    scout_lfg_players,
    set_career_tactic,
    start_career_cup,
    start_team_from_stack,
    toggle_friend_stack,
    watch_live_event,
)
from .storage import DEFAULT_SAVE_PATH, load_game, save_game


STATIC_DIR = Path(__file__).resolve().parent.parent / "static"


class GameSession:
    def __init__(
        self,
        save_path: Path = DEFAULT_SAVE_PATH,
        career_save_path: Path | None = None,
    ) -> None:
        self.save_path = save_path
        self.career_save_path = career_save_path or (
            save_path.parent / "career_save.json"
            if save_path != DEFAULT_SAVE_PATH
            else DEFAULT_CAREER_SAVE_PATH
        )
        self.state: GameState | None = load_game(save_path)
        self.career: ProCareerState | None = load_pro_career(self.career_save_path)

    def metadata(self) -> dict[str, Any]:
        return {
            "titles": {k: asdict(v) for k, v in GAME_TITLES.items()},
            "tactics": {k: asdict(v) for k, v in TACTICS.items()},
            "tiers": {str(k): asdict(v) for k, v in TOURNAMENT_TIERS.items()},
        }

    def career_metadata(self) -> dict[str, Any]:
        return {
            "roles": list(FPS_ROLES),
            "traits": PLAYER_TRAITS,
            "tactics": {k: asdict(v) for k, v in TACTICS.items()},
            "tiers": {str(k): asdict(v) for k, v in TOURNAMENT_TIERS.items()},
        }

    def payload(self, message: str = "", ok: bool = True, match: dict | None = None) -> dict[str, Any]:
        standings = {}
        if self.state:
            for k in self.state.divisions:
                standings[k] = get_league_standings(self.state, k)
        return {
            "ok": ok,
            "message": message,
            "has_save": self.save_path.exists(),
            "state": self.state.to_dict() if self.state else None,
            "standings": standings,
            "meta": self.metadata(),
            "match": match,
        }

    def career_payload(
        self,
        message: str = "",
        ok: bool = True,
        match: dict[str, Any] | None = None,
        live_event: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        return {
            "ok": ok,
            "message": message,
            "has_save": self.career_save_path.exists(),
            "career": self.career.to_dict() if self.career else None,
            "standings": get_career_standings(self.career) if self.career else [],
            "meta": self.career_metadata(),
            "match": match,
            "live_event": live_event,
        }

    def handle_action(self, body: dict[str, Any]) -> dict[str, Any]:
        if not self.state:
            return self.payload("No active career. Start a new organization first.", ok=False)

        action = body.get("action", "")
        ok = False
        msg = "Unknown action."
        match_dict: dict[str, Any] | None = None

        if action == "switch_division":
            ok, msg = switch_division(self.state, str(body.get("title_key", "")))
        elif action == "launch_division":
            ok, msg = launch_division(self.state, str(body.get("title_key", "")))
        elif action == "set_tactic":
            ok, msg = set_tactic(self.state, str(body.get("tactic_key", "")))
        elif action == "toggle_starter":
            ok, msg = toggle_starter(self.state, str(body.get("player_id", "")))
        elif action == "renew_contract":
            ok, msg = renew_contract(self.state, str(body.get("player_id", "")))
        elif action == "release_player":
            ok, msg = release_player(self.state, str(body.get("player_id", "")))
        elif action == "sign_free_agent":
            ok, msg = sign_free_agent(
                self.state,
                str(body.get("agent_id", "")),
                body.get("replace_player_id") or None,
            )
        elif action == "buyout_rival_player":
            ok, msg = buyout_rival_player(
                self.state,
                str(body.get("rival_id", "")),
                str(body.get("player_id", "")),
            )
        elif action == "refresh_market":
            ok, msg = refresh_market(self.state)
        elif action == "scout_youth":
            ok, msg = scout_youth(self.state)
        elif action == "promote_academy":
            ok, msg = promote_academy_player(self.state, str(body.get("player_id", "")))
        elif action == "release_academy":
            ok, msg = release_academy_player(self.state, str(body.get("player_id", "")))
        elif action == "hire_staff":
            ok, msg = hire_staff(self.state, str(body.get("staff_id", "")))
        elif action == "fire_staff":
            ok, msg = fire_staff(self.state, str(body.get("staff_id", "")))
        elif action == "weekly_action":
            ok, msg = perform_weekly_action(self.state, str(body.get("kind", "")))
        elif action == "play_league_matchday":
            ok, msg, res = play_league_matchday(self.state)
            match_dict = res.to_dict() if res else None
        elif action == "start_tournament":
            ok, msg = start_tournament(self.state, int(body.get("tier", 1)))
        elif action == "play_tournament_match":
            ok, msg, res = play_next_tournament_match(self.state)
            match_dict = res.to_dict() if res else None
        elif action == "clear_tournament":
            ok, msg = clear_finished_tournament(self.state)

        if ok:
            save_game(self.state, self.save_path)
        return self.payload(msg, ok=ok, match=match_dict)

    def handle_career_action(self, body: dict[str, Any]) -> dict[str, Any]:
        if not self.career:
            return self.career_payload("No active player career. Create your player first.", ok=False)

        action = body.get("action", "")
        ok = False
        msg = "Unknown action."
        match_dict: dict[str, Any] | None = None
        event_dict: dict[str, Any] | None = None

        if action == "play_practice":
            ok, msg, match_dict = play_practice_match(
                self.career, use_stack=bool(body.get("use_stack", False))
            )
        elif action == "practice":
            ok, msg = practice_grow(self.career, str(body.get("kind", "")))
        elif action == "scout_lfg":
            ok, msg = scout_lfg_players(self.career)
        elif action == "add_friend":
            ok, msg = add_friend(self.career, str(body.get("player_id", "")))
        elif action == "toggle_stack":
            ok, msg = toggle_friend_stack(self.career, str(body.get("friend_id", "")))
        elif action == "remove_friend":
            ok, msg = remove_friend(self.career, str(body.get("friend_id", "")))
        elif action == "start_team":
            ok, msg = start_team_from_stack(
                self.career,
                str(body.get("team_name", "")),
                str(body.get("team_tag", "")),
            )
        elif action == "set_tactic":
            ok, msg = set_career_tactic(self.career, str(body.get("tactic_key", "")))
        elif action == "play_team_matchday":
            ok, msg, match_dict = play_team_matchday(self.career)
        elif action == "start_cup":
            ok, msg = start_career_cup(self.career, int(body.get("tier", 1)))
        elif action == "play_cup_match":
            ok, msg, match_dict = play_career_cup_match(self.career)
        elif action == "close_cup":
            ok, msg = close_career_cup(self.career)
        elif action == "watch_event":
            ok, msg, event_dict = watch_live_event(
                self.career,
                str(body.get("event_id", "")),
                attend_lan=bool(body.get("attend_lan", False)),
                pick_side=str(body.get("pick_side", "a")),
            )

        if ok:
            save_pro_career(self.career, self.career_save_path)
        return self.career_payload(msg, ok=ok, match=match_dict, live_event=event_dict)


def make_handler(session: GameSession):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, format: str, *args: Any) -> None:
            return

        def _send_json(self, data: dict[str, Any], status: int = HTTPStatus.OK) -> None:
            raw = json.dumps(data).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(raw)

        def _read_json(self) -> dict[str, Any]:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0:
                return {}
            raw = self.rfile.read(length)
            try:
                return json.loads(raw.decode("utf-8"))
            except json.JSONDecodeError:
                return {}

        def _serve_static(self, rel_path: str) -> None:
            target = (STATIC_DIR / rel_path.lstrip("/")).resolve()
            if not str(target).startswith(str(STATIC_DIR.resolve())) or not target.is_file():
                self.send_error(HTTPStatus.NOT_FOUND, "File not found")
                return
            mime, _ = mimetypes.guess_type(str(target))
            data = target.read_bytes()
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", f"{mime or 'application/octet-stream'}; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self) -> None:
            path = self.path.split("?", 1)[0]
            if path == "/api/state":
                self._send_json(session.payload())
            elif path == "/api/career/state":
                self._send_json(session.career_payload())
            elif path == "/" or path == "/index.html":
                self._serve_static("index.html")
            else:
                self._serve_static(path)

        def do_POST(self) -> None:
            path = self.path.split("?", 1)[0]
            body = self._read_json()

            # New FPS Road-to-Pro Career Endpoints
            if path == "/api/career/new":
                session.career = create_pro_career(
                    handle=str(body.get("handle", "Kairo")),
                    role=str(body.get("role", "Entry")),
                    trait=str(body.get("trait", "aim_demon")),
                )
                save_pro_career(session.career, session.career_save_path)
                self._send_json(session.career_payload(f"Welcome to StrikeZone, {session.career.player.handle}!"))
                return
            if path == "/api/career/load":
                loaded = load_pro_career(session.career_save_path)
                if not loaded:
                    self._send_json(session.career_payload("No saved career found.", ok=False))
                else:
                    session.career = loaded
                    self._send_json(session.career_payload(f"Loaded {loaded.player.handle} (Day {loaded.day})."))
                return
            if path == "/api/career/save":
                if not session.career:
                    self._send_json(session.career_payload("No active career to save.", ok=False))
                else:
                    save_pro_career(session.career, session.career_save_path)
                    self._send_json(session.career_payload("Career saved."))
                return
            if path == "/api/career/action":
                self._send_json(session.handle_career_action(body))
                return

            # Legacy Org Manager Endpoints (preserved)
            if path == "/api/new_game":
                org_name = str(body.get("org_name", "Neon Esports"))
                org_tag = str(body.get("org_tag", "NEO"))
                title = str(body.get("starting_title", "strikezone"))
                session.state = create_new_game(org_name, org_tag, starting_title=title)
                save_game(session.state, session.save_path)
                self._send_json(session.payload(f"Founded {session.state.org_name}!"))
            elif path == "/api/load_game":
                loaded = load_game(session.save_path)
                if not loaded:
                    self._send_json(session.payload("No saved game found.", ok=False))
                else:
                    session.state = loaded
                    self._send_json(session.payload(f"Loaded {loaded.org_name} (Week {loaded.week})."))
            elif path == "/api/save_game":
                if not session.state:
                    self._send_json(session.payload("No active career to save.", ok=False))
                else:
                    save_game(session.state, session.save_path)
                    self._send_json(session.payload("Career saved."))
            elif path == "/api/action":
                self._send_json(session.handle_action(body))
            else:
                self._send_json({"ok": False, "message": "Endpoint not found"}, status=HTTPStatus.NOT_FOUND)

    return Handler


def create_server(host: str = "127.0.0.1", port: int = 8080, save_path: Path = DEFAULT_SAVE_PATH) -> ThreadingHTTPServer:
    session = GameSession(save_path=save_path)
    return ThreadingHTTPServer((host, port), make_handler(session))
