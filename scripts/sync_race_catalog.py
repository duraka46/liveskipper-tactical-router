#!/usr/bin/env python3
"""Mirror public course definitions, retaining the existing future-only list plus live courses."""
import datetime as dt
import json
import math
import pathlib
import re
import sys
import urllib.request

API = "https://liveskipper-race-mmmd7dzuaa-od.a.run.app/api/races"
ALLOWED = {"open", "scheduled", "upcoming", "published"}
UTC = dt.timezone.utc

def iso(value):
    t = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    if t.tzinfo is None:
        raise ValueError("Missing timezone")
    return t.astimezone(UTC)

def point(p):
    for k, maximum in (("lat", 89), ("lon", 180)):
        v = p[k]
        if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) or abs(v) > maximum:
            raise ValueError("Invalid coordinate")
    return {"lat": p["lat"], "lon": p["lon"]}

def public_courses(data, now, include_started=False):
    if not isinstance(data, dict) or not isinstance(data.get("races"), list) or not data["races"]:
        raise ValueError("Empty or invalid upstream response; preserve previous catalogue")
    found = {}
    for entry in data["races"]:
        c = entry.get("course", entry)
        if c.get("is_challenge") is True or c.get("visibility") not in {"official", "public"} or c.get("status") not in (ALLOWED | {"closing"} if include_started else ALLOWED):
            continue
        if not c.get("start_time"):
            continue
        if not include_started and iso(c["start_time"]) <= now:
            continue
        if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}", c["race_id"]) or not isinstance(c["name"], str):
            raise ValueError("Invalid future course identity")
        start = point(c["start"])
        for k in ("radius_nm", "default_heading"):
            v = c["start"].get(k)
            if isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v):
                start[k] = v
        gates = []
        if not isinstance(c["gates"], list) or not 1 <= len(c["gates"]) <= 100:
            raise ValueError("Invalid future gate list")
        for i, g in enumerate(c["gates"]):
            if g["kind"] != ("finish" if i == len(c["gates"])-1 else "gate"):
                raise ValueError("Invalid gate order")
            a, b = point(g["a"]), point(g["b"])
            if a == b:
                raise ValueError("Degenerate gate")
            gates.append({"id": g.get("id"), "name": g.get("name", ""), "kind": g["kind"], "a": a, "b": b})
        course = {k: c[k] for k in ("race_id", "name", "boat_id", "status", "visibility", "start_time")}
        course.update(is_challenge=False, simulation_speed=c.get("simulation_speed", 1), start=start, gates=gates)
        found[course["race_id"]] = {"course": course}
    return [found[key] for key in sorted(found)]

def sync(path, now=None):
    now = now or dt.datetime.now(UTC)
    req = urllib.request.Request(API, headers={"Accept": "application/json", "User-Agent": "LiveSkipper-Tactical-Router-Catalogue/1.0"})
    with urllib.request.urlopen(req, timeout=30) as response:
        payload = response.read(2_000_001)
    if len(payload) > 2_000_000:
        raise ValueError("Unexpected upstream response size")
    data = json.loads(payload)
    rows = public_courses(data, now)
    live_rows = public_courses(data, now, include_started=True)
    prior = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    if prior.get("races") == rows and prior.get("live_races") == live_rows and prior.get("checked_at"):
        if (now - iso(prior["checked_at"])).total_seconds() < 3600:
            print(f"{len(rows)} future races: unchanged, no commit required")
            return
    result = {"source":"LiveSkipper API", "checked_at":now.isoformat().replace("+00:00", "Z"), "races":rows, "live_races":live_rows}
    content = json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
    tmp = path.with_suffix(".tmp")
    tmp.write_text(content, encoding="utf-8")
    tmp.replace(path)
    print(f"Verified {len(rows)} future races")

if __name__ == "__main__":
    sync(pathlib.Path(sys.argv[1]))

