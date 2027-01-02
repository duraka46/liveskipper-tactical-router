#!/usr/bin/env python3
"""Mirror public official courses; keep started courses for 60 days. No router code is touched."""
import datetime as dt
import json
import math
import pathlib
import re
import sys
import urllib.request

API = "https://liveskipper-race-mmmd7dzuaa-od.a.run.app/api/races"
FUTURE = {"open", "scheduled", "upcoming", "published"}
STARTED = FUTURE | {"started", "running", "active", "in_progress", "closed", "finished", "completed", "ended"}
ARCHIVE = dt.timedelta(days=60)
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

def public_courses(data, now, require_rows=True):
    if not isinstance(data, dict) or not isinstance(data.get("races"), list) or (require_rows and not data["races"]):
        raise ValueError("Empty or invalid upstream response; preserve previous catalogue")
    found = {}
    for entry in data["races"]:
        c = entry.get("course", entry)
        if c.get("is_challenge") is True or c.get("visibility") not in {"official", "public"}:
            continue
        if not c.get("start_time"):
            continue
        start_time = iso(c["start_time"])
        if start_time <= now - ARCHIVE or c.get("status") not in (STARTED if start_time <= now else FUTURE):
            continue
        if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}", c["race_id"]) or not isinstance(c["name"], str):
            raise ValueError("Invalid course identity")
        start = point(c["start"])
        for k in ("radius_nm", "default_heading"):
            v = c["start"].get(k)
            if isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v):
                start[k] = v
        gates = []
        if not isinstance(c["gates"], list) or not 1 <= len(c["gates"]) <= 100:
            raise ValueError("Invalid gate list")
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

def merge_courses(data, previous, now, seed=None):
    """Newest upstream wins; retain absent, previously public started courses.
    Never revive a future race missing from the current upstream catalogue.
    An explicitly removed/private/invalid current ID suppresses prior copies.
    """
    rows = public_courses(data, now)
    raw_ids = {c.get("race_id") for entry in data["races"]
               if isinstance(c := entry.get("course", entry), dict)}
    found = {row["course"]["race_id"]: row for row in rows}
    for archive in (previous, seed):
        if not archive or not isinstance(archive.get("races"), list):
            continue
        for row in public_courses(archive, now, require_rows=False):
            c = row["course"]
            if iso(c["start_time"]) <= now and c["race_id"] not in raw_ids and c["race_id"] not in found:
                found[c["race_id"]] = row
    return [found[key] for key in sorted(found)]

def sync(path, now=None, seed_path=None):
    now = now or dt.datetime.now(UTC)
    req = urllib.request.Request(API, headers={"Accept": "application/json", "User-Agent": "LiveSkipper-Tactical-Router-Catalogue/1.0"})
    with urllib.request.urlopen(req, timeout=30) as response:
        payload = response.read(2_000_001)
    if len(payload) > 2_000_000:
        raise ValueError("Unexpected upstream response size")
    prior = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    seed = json.loads(seed_path.read_text(encoding="utf-8")) if seed_path and seed_path.exists() else {}
    rows = merge_courses(json.loads(payload), prior, now, seed)
    if prior.get("races") == rows and prior.get("checked_at"):
        if (now - iso(prior["checked_at"])).total_seconds() < 3600:
            print(f"{len(rows)} public races: unchanged, no commit required")
            return
    result = {"source":"LiveSkipper API", "checked_at":now.isoformat().replace("+00:00", "Z"), "races":rows}
    content = json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
    tmp = path.with_suffix(".tmp")
    tmp.write_text(content, encoding="utf-8")
    tmp.replace(path)
    print(f"Verified {len(rows)} public races (upcoming + archive)")

if __name__ == "__main__":
    sync(pathlib.Path(sys.argv[1]), seed_path=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else None)
