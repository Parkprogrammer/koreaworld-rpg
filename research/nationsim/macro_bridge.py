"""Non-blocking HTTP clients and closed-loop coupler between nationsim backbone,
macro-service (:8788), and mind-service (:8787).

Uses only Python 3.12 stdlib (urllib.request, json, threading, time) so it
requires zero extra pip dependencies and never raises into the simulation loop.
All network calls are designed to run on a background worker thread / executor
so the GPU simulation tick thread is never blocked.
"""
from __future__ import annotations

import json
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from .sim_audit import RealityAuditor


def _json_request(
    url: str,
    method: str,
    *,
    payload: dict | list | None = None,
    token: str = "",
    timeout: float = 3.0,
) -> tuple[bool, Any, str]:
    """Perform a JSON HTTP GET or POST using urllib.request. Never raises."""
    headers = {"Accept": "application/json"}
    data: bytes | None = None
    if payload is not None:
        try:
            data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        except (TypeError, ValueError) as exc:
            return False, None, f"encode error: {type(exc).__name__}: {exc}"
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = f"Bearer {token}"

    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=float(timeout)) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            if not raw.strip():
                return True, {}, ""
            try:
                parsed = json.loads(raw)
            except json.JSONDecodeError as exc:
                return False, None, f"json decode error: {exc}"
            return True, parsed, ""
    except urllib.error.HTTPError as exc:
        return False, None, f"HTTP {exc.code}: {exc.reason}"
    except Exception as exc:
        return False, None, f"{type(exc).__name__}: {exc}"


class _BaseJsonClient:
    """Shared stdlib JSON HTTP client with connection/error telemetry. Never raises."""

    def __init__(self, url: str = "", *, token: str = "", timeout: float = 3.0):
        self.url = str(url or "").strip().rstrip("/")
        self.token = str(token or "")
        self.timeout = max(0.1, float(timeout))
        self.connected = False
        self.errors = 0
        self.last_ok_mono = 0.0
        self.last_error = ""
        self._lock = threading.Lock()

    def _call(self, method: str, path: str, payload: dict | list | None = None) -> Any:
        if not self.url:
            with self._lock:
                self.connected = False
                self.last_error = "client url not configured"
            return None
        target = self.url + (path if path.startswith("/") else "/" + path)
        ok, data, err = _json_request(
            target,
            method,
            payload=payload,
            token=self.token,
            timeout=self.timeout,
        )
        now = time.monotonic()
        with self._lock:
            if ok:
                self.connected = True
                self.last_ok_mono = now
                self.last_error = ""
            else:
                self.connected = False
                self.errors += 1
                self.last_error = err
        return data if ok else None

    def status(self) -> dict:
        with self._lock:
            return {
                "configured": bool(self.url),
                "url": self.url,
                "connected": bool(self.connected),
                "errors": int(self.errors),
                "last_ok_mono": round(float(self.last_ok_mono), 3),
                "last_error": self.last_error,
            }


class MacroHttpClient(_BaseJsonClient):
    """Stdlib JSON HTTP client for macro-service.mjs (default :8788). Never raises."""

    def __init__(self, url: str = "http://127.0.0.1:8788", *, token: str = "", timeout: float = 3.0):
        super().__init__(url, token=token, timeout=timeout)

    def healthz(self) -> dict | None:
        return self._call("GET", "/healthz")

    def get_state(self) -> dict | None:
        return self._call("GET", "/state")

    def get_news(self, limit: int = 20) -> dict | list | None:
        n = max(1, min(int(limit), 200))
        q = urllib.parse.urlencode({"limit": n})
        return self._call("GET", f"/news?{q}")

    def get_directives(self) -> dict | None:
        return self._call("GET", "/directives")

    def post_micro(self, payload: dict) -> dict | None:
        return self._call("POST", "/micro", payload=payload)

    def post_tick(self, payload: dict) -> dict | None:
        return self._call("POST", "/tick", payload=payload)

    def post_policy(self, payload: dict) -> dict | None:
        return self._call("POST", "/policy", payload=payload)

    def post_shock(self, payload: dict) -> dict | None:
        return self._call("POST", "/shock", payload=payload)


class MindSocialClient(_BaseJsonClient):
    """Stdlib JSON HTTP client for mind-service.mjs background social endpoints (:8787)."""

    def __init__(self, url: str = "http://127.0.0.1:8787", *, token: str = "", timeout: float = 3.0):
        super().__init__(url, token=token, timeout=timeout)

    def post_world_brief(self, brief: dict | str) -> dict | None:
        body = brief if isinstance(brief, dict) else {"brief": str(brief)}
        return self._call("POST", "/world-brief", payload=body)

    def post_social_tick(self, t: float, opts: dict | None = None) -> dict | None:
        body: dict[str, Any] = {"t": float(t)}
        if isinstance(opts, dict):
            for k, v in opts.items():
                if k != "t":
                    body[k] = v
        return self._call("POST", "/social-tick", payload=body)

    def get_sentiment(self) -> dict | None:
        return self._call("GET", "/sentiment")


def _extract_world_brief(obj: Any) -> dict | str | None:
    if not isinstance(obj, dict):
        return None
    brief = obj.get("worldBrief")
    if brief is None:
        brief = obj.get("world_brief")
    if isinstance(brief, dict) and brief:
        return brief
    if isinstance(brief, str) and brief.strip():
        return brief.strip()
    return None


def _extract_schedule_overrides(obj: Any) -> list[dict]:
    """Normalize scheduleOverrides from list or dict shapes into a list of override entries."""
    if not isinstance(obj, dict):
        return []
    raw = obj.get("scheduleOverrides")
    if raw is None:
        raw = obj.get("schedule_overrides")
    if raw is None:
        return []

    entries: list[dict] = []
    if isinstance(raw, list):
        for item in raw:
            if isinstance(item, dict):
                entries.append(dict(item))
    elif isinstance(raw, dict):
        top_day = raw.get("day")
        if "national" in raw and isinstance(raw["national"], dict):
            e = dict(raw["national"])
            if "day" not in e and top_day is not None:
                e["day"] = top_day
            e["region"] = ""
            entries.append(e)
        regions_map = raw.get("regions") if isinstance(raw.get("regions"), dict) else None
        if regions_map is not None:
            for rname, spec in regions_map.items():
                if isinstance(spec, dict):
                    e = dict(spec)
                    if "day" not in e and top_day is not None:
                        e["day"] = top_day
                    e["region"] = str(rname)
                    entries.append(e)
        else:
            # Flat map: {"national": {...}, "서울": {...}}
            for k, v in raw.items():
                if k in ("day", "national", "regions"):
                    continue
                if isinstance(v, dict):
                    e = dict(v)
                    if "day" not in e and top_day is not None:
                        e["day"] = top_day
                    e["region"] = "" if k in ("*", "all", "전국") else str(k)
                    entries.append(e)
    return entries


def _clean_str_or_none(val: Any) -> str | None:
    if val is None:
        return None
    s = str(val).strip()
    return s if s else None


def _clean_more(val: Any) -> tuple[tuple[str, str], ...]:
    if not isinstance(val, (list, tuple)):
        return ()
    out: list[tuple[str, str]] = []
    for item in val:
        if isinstance(item, (list, tuple)) and len(item) >= 2:
            out.append((str(item[0]), str(item[1])))
        elif isinstance(item, dict):
            ev = str(item.get("event") or "")
            evn = str(item.get("event_name") or item.get("eventName") or "")
            if ev or evn:
                out.append((ev, evn))
    return tuple(out)


class MacroCoupler:
    """Closed-loop orchestrator coupling nationsim backbone, macro-service, and mind-service."""

    def __init__(
        self,
        macro_client: MacroHttpClient | None,
        *,
        mind_social_client: MindSocialClient | None = None,
        auditor: RealityAuditor | None = None,
        macro_every_s: float = 15.0,
        social_every_s: float = 20.0,
        audit_every_s: float = 30.0,
        news_limit: int = 20,
    ):
        self.macro_client = macro_client
        self.mind_social_client = mind_social_client
        self.auditor = auditor
        self.macro_every_s = max(0.0, float(macro_every_s))
        self.social_every_s = max(0.0, float(social_every_s))
        self.audit_every_s = max(0.0, float(audit_every_s))
        self.news_limit = max(1, int(news_limit))

        # Cached latest state
        self.macro_state: dict | None = None
        self.directives: dict | None = None
        self.news: dict | list | None = None
        self.sentiment: dict | None = None
        self.audit_report: dict | None = None

        # Telemetry counters
        self.sync_count = 0
        self.policy_calls = 0
        self.shock_calls = 0
        self.social_ticks = 0
        self.briefs_pushed = 0
        self.schedule_updates = 0

        # Cadence and deduplication tracking
        self._last_macro_mono: float | None = None
        self._last_social_mono: float | None = None
        self._last_audit_mono: float | None = None
        self._last_game_day: int = 0
        self._applied_overrides: dict[tuple[int, str], tuple] = {}
        self._lock = threading.Lock()

    def _apply_schedule_overrides(self, schedule: Any, source_obj: Any, *, default_day: int = 0) -> int:
        """Apply scheduleOverrides safely to a DaySchedule without redundant version bumps."""
        if schedule is None:
            return 0
        entries = _extract_schedule_overrides(source_obj)
        if not entries:
            return 0

        applied = 0
        index = getattr(schedule, "index", {}) or {}
        for entry in entries:
            try:
                day = int(entry.get("day", default_day))
            except (TypeError, ValueError):
                day = int(default_day)

            region_raw = entry.get("region")
            if region_raw is None:
                region_raw = entry.get("sido", entry.get("group", ""))
            region = str(region_raw or "").strip()
            is_national = region in ("", "national", "all", "*", "전국")

            weather = _clean_str_or_none(entry.get("weather"))
            event = _clean_str_or_none(entry.get("event"))
            event_name = _clean_str_or_none(entry.get("event_name", entry.get("eventName")))
            more = _clean_more(entry.get("more"))
            merge = bool(entry.get("merge", False))

            if weather is None and event is None and event_name is None and not more:
                continue

            if not is_national and region not in index:
                # Unknown region group: skip safely instead of raising KeyError
                continue

            key = (day, "" if is_national else region)
            sig = (weather, event, event_name, more, merge if not is_national else False)
            with self._lock:
                if self._applied_overrides.get(key) == sig:
                    continue

            try:
                if is_national:
                    schedule.set_day(day, weather=weather, event=event, event_name=event_name, more=more)
                else:
                    schedule.set_region(
                        day,
                        region,
                        weather=weather,
                        event=event,
                        event_name=event_name,
                        more=more,
                        merge=merge,
                    )
            except Exception:
                continue

            with self._lock:
                self._applied_overrides[key] = sig
                self.schedule_updates += 1
            applied += 1
        return applied

    def _push_world_brief_if_present(self, *sources: Any) -> bool:
        if self.mind_social_client is None:
            return False
        brief = None
        for src in sources:
            brief = _extract_world_brief(src)
            if brief is not None:
                break
        if brief is None:
            return False
        res = self.mind_social_client.post_world_brief(brief)
        if res is not None:
            with self._lock:
                self.briefs_pushed += 1
            return True
        return False

    def sync_step(
        self,
        world_snapshot: dict,
        *,
        schedule: Any = None,
        engine: Any = None,
        regions_obj: Any = None,
        now_mono: float | None = None,
        force: bool = False,
    ) -> dict:
        """Run one cadence-aware closed-loop sync cycle without raising."""
        now = time.monotonic() if now_mono is None else float(now_mono)
        snap = world_snapshot if isinstance(world_snapshot, dict) else {}
        clock = snap.get("clock") if isinstance(snap.get("clock"), dict) else {}

        try:
            game_day = int(clock.get("day", self._last_game_day))
        except (TypeError, ValueError):
            game_day = self._last_game_day
        try:
            game_s = float(clock.get("game_s", 0.0))
        except (TypeError, ValueError):
            game_s = 0.0
        t_hours = game_s / 3600.0 if game_s > 0 else float(clock.get("hour", 0.0) or 0.0)

        with self._lock:
            self._last_game_day = game_day
            social_due = force or self._last_social_mono is None or (now - self._last_social_mono >= self.social_every_s)
            macro_due = force or self._last_macro_mono is None or (now - self._last_macro_mono >= self.macro_every_s)
            audit_due = force or self._last_audit_mono is None or (now - self._last_audit_mono >= self.audit_every_s)

        # 1. Mind-service background social tick & citizen sentiment fetch
        if self.mind_social_client is not None:
            if social_due:
                tick_opts = {
                    "day": game_day,
                    "hour": clock.get("hour"),
                    "weekday": clock.get("weekday"),
                    "weekend": clock.get("weekend"),
                }
                tick_res = self.mind_social_client.post_social_tick(t_hours, opts=tick_opts)
                with self._lock:
                    if tick_res is not None:
                        self.social_ticks += 1
                    self._last_social_mono = now
            if social_due or macro_due:
                sent = self.mind_social_client.get_sentiment()
                if isinstance(sent, dict):
                    with self._lock:
                        self.sentiment = sent

        # 2-5. Macro-service micro push, state/directives pull, world brief & schedule overrides
        schedule_applied = 0
        brief_pushed = False
        if self.macro_client is not None and macro_due:
            with self._lock:
                cur_sentiment = dict(self.sentiment) if isinstance(self.sentiment, dict) else None
            raw_acts = snap.get("activities") if isinstance(snap.get("activities"), dict) else {}
            act_total = sum(float(v) for v in raw_acts.values() if isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 0)
            if act_total > 1.5:
                act_shares = {str(k): round(float(v) / act_total, 4) for k, v in raw_acts.items() if isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 0}
            else:
                act_shares = {str(k): round(float(v), 4) for k, v in raw_acts.items() if isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 0}
            raw_hot = snap.get("hotTiles") if isinstance(snap.get("hotTiles"), list) else (snap.get("hot_tiles") if isinstance(snap.get("hot_tiles"), list) else [])
            hot_tiles_norm = []
            for item in raw_hot[:20]:
                if isinstance(item, dict):
                    hot_tiles_norm.append({"tile": str(item.get("tile", item.get("id", ""))), "count": int(item.get("count", item.get("agents", 0)) or 0)})
                elif isinstance(item, (list, tuple)) and len(item) >= 2:
                    hot_tiles_norm.append({"tile": str(item[0]), "count": int(item[1] or 0)})
            transit_share = float(act_shares.get("transit", 0.0))
            micro_payload = {
                "gameDay": int(game_day),
                "hour": round(float(clock.get("hour", 0.0) or 0.0), 2),
                "agents": int(snap.get("agents", 0) or 0),
                "activities": act_shares,
                "hotTiles": hot_tiles_norm,
                "avgCongestion": round(min(1.0, max(0.0, transit_share * 3.0)), 3),
            }
            if cur_sentiment is not None:
                micro_payload["sentiment"] = cur_sentiment

            self.macro_client.post_micro(micro_payload)
            state = self.macro_client.get_state()
            directives = self.macro_client.get_directives()
            news = self.macro_client.get_news(limit=self.news_limit)

            with self._lock:
                if isinstance(state, dict):
                    self.macro_state = state
                if isinstance(directives, dict):
                    self.directives = directives
                if news is not None:
                    self.news = news
                self._last_macro_mono = now
                active_directives = self.directives

            if active_directives is not None:
                brief_pushed = self._push_world_brief_if_present(active_directives)
                if schedule is not None:
                    schedule_applied = self._apply_schedule_overrides(
                        schedule,
                        active_directives,
                        default_day=game_day,
                    )

        # 6. Calibration audit on cadence
        if self.auditor is not None and audit_due:
            with self._lock:
                m_state = self.macro_state
                c_sent = self.sentiment
            try:
                report = self.auditor.evaluate(
                    snap,
                    macro_state=m_state,
                    sentiment=c_sent,
                    engine=engine,
                    regions_obj=regions_obj,
                )
            except Exception as exc:
                report = {
                    "ok": False,
                    "status": "alert",
                    "score": 0,
                    "error": f"{type(exc).__name__}: {exc}",
                    "estimated": True,
                }
            with self._lock:
                self.audit_report = report
                self._last_audit_mono = now

        with self._lock:
            self.sync_count += 1
            return {
                "ok": True,
                "sync_count": self.sync_count,
                "macro_due": macro_due,
                "social_due": social_due,
                "audit_due": audit_due,
                "macro_connected": bool(self.macro_client and self.macro_client.connected),
                "mind_connected": bool(self.mind_social_client and self.mind_social_client.connected),
                "brief_pushed": brief_pushed,
                "schedule_applied": schedule_applied,
                "macro_state": self.macro_state,
                "directives": self.directives,
                "sentiment": self.sentiment,
                "audit_report": self.audit_report,
            }

    def apply_policy(self, payload: dict, *, schedule: Any = None, default_day: int | None = None) -> dict:
        """Forward a policy action to macro-service, refresh state/directives, and push worldBrief."""
        with self._lock:
            self.policy_calls += 1
            day = self._last_game_day if default_day is None else int(default_day)
        if self.macro_client is None:
            return {"ok": False, "error": "macro client not configured"}

        res = self.macro_client.post_policy(payload)
        if res is None:
            return {"ok": False, "error": self.macro_client.last_error or "macro service unreachable"}

        state = self.macro_client.get_state()
        directives = self.macro_client.get_directives()
        news = self.macro_client.get_news(limit=self.news_limit)
        with self._lock:
            if isinstance(state, dict):
                self.macro_state = state
            if isinstance(directives, dict):
                self.directives = directives
            if news is not None:
                self.news = news
            cur_directives = self.directives
            cur_state = self.macro_state

        brief_pushed = self._push_world_brief_if_present(cur_directives, res)
        schedule_applied = 0
        if schedule is not None:
            schedule_applied = self._apply_schedule_overrides(
                schedule,
                cur_directives if cur_directives is not None else res,
                default_day=day,
            )

        return {
            "ok": True,
            "result": res,
            "macro_state": cur_state,
            "directives": cur_directives,
            "brief_pushed": brief_pushed,
            "schedule_applied": schedule_applied,
        }

    def apply_shock(self, payload: dict, *, schedule: Any = None, default_day: int | None = None) -> dict:
        """Forward a shock event to macro-service, apply schedule overrides, and push worldBrief."""
        with self._lock:
            self.shock_calls += 1
            fallback_day = self._last_game_day
        if default_day is not None:
            day = int(default_day)
        elif isinstance(payload, dict) and payload.get("day") is not None:
            try:
                day = int(payload["day"])
            except (TypeError, ValueError):
                day = fallback_day
        else:
            day = fallback_day

        if self.macro_client is None:
            return {"ok": False, "error": "macro client not configured"}

        res = self.macro_client.post_shock(payload)
        if res is None:
            return {"ok": False, "error": self.macro_client.last_error or "macro service unreachable"}

        state = self.macro_client.get_state()
        directives = self.macro_client.get_directives()
        news = self.macro_client.get_news(limit=self.news_limit)
        with self._lock:
            if isinstance(state, dict):
                self.macro_state = state
            if isinstance(directives, dict):
                self.directives = directives
            if news is not None:
                self.news = news
            cur_directives = self.directives
            cur_state = self.macro_state

        schedule_applied = 0
        if schedule is not None:
            schedule_applied += self._apply_schedule_overrides(schedule, cur_directives, default_day=day)
            if schedule_applied == 0 and isinstance(res, dict):
                schedule_applied += self._apply_schedule_overrides(schedule, res, default_day=day)

        brief_pushed = self._push_world_brief_if_present(cur_directives, res)

        return {
            "ok": True,
            "result": res,
            "macro_state": cur_state,
            "directives": cur_directives,
            "schedule_applied": schedule_applied,
            "brief_pushed": brief_pushed,
        }

    def status(self) -> dict:
        """Compact telemetry summary suitable for /api/stats and /healthz."""
        with self._lock:
            audit_status = self.audit_report.get("status") if isinstance(self.audit_report, dict) else None
            audit_score = self.audit_report.get("score") if isinstance(self.audit_report, dict) else None
            return {
                "macro": self.macro_client.status()
                if self.macro_client is not None
                else {"configured": False, "connected": False},
                "mind_social": self.mind_social_client.status()
                if self.mind_social_client is not None
                else {"configured": False, "connected": False},
                "sync_count": int(self.sync_count),
                "policy_calls": int(self.policy_calls),
                "shock_calls": int(self.shock_calls),
                "social_ticks": int(self.social_ticks),
                "briefs_pushed": int(self.briefs_pushed),
                "schedule_updates": int(self.schedule_updates),
                "audit_status": audit_status,
                "audit_score": audit_score,
                "has_macro_state": self.macro_state is not None,
                "has_directives": self.directives is not None,
                "has_news": self.news is not None,
                "has_sentiment": self.sentiment is not None,
                "cadence_s": {
                    "macro": self.macro_every_s,
                    "social": self.social_every_s,
                    "audit": self.audit_every_s,
                },
            }
