"""Reproduce a matched, offline sample of simulated stops. Print counts only."""
import argparse
import json
from pathlib import Path
import subprocess
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from nationsim import engine, meeting_places, minds_bridge as mb, population, regions  # noqa: E402
from nationsim.backend import Backend  # noqa: E402
from nationsim.plans import DAY  # noqa: E402
from nationsim.schedule import DaySchedule  # noqa: E402


def observe(p, r, schedule, evening=True):
    # Normal closed-form days. No fixed identities, jobs, partners, prior
    # ties or edits to individual stops. Include time alone after work.
    minutes = list(range(715, 817, 6))
    if evening:
        minutes.extend(range(1080, 1320, 6))
    e = engine.Engine(p, Backend("numpy"), schedule=schedule, t_start=714 * 60)
    hub = mb.MindsTileHub(e, e.clock, regions=r)
    bridge = mb.MindsBridge(hub, None, state_path="", shared=True)
    try:
        for day in range(28):
            for minute in minutes:
                e.advance_to(day * DAY + minute * 60)
                profiles = bridge._idle_profiles()
                if len(profiles) > 8:
                    raise AssertionError("idle profile budget exceeded")
                if profiles:
                    yield [int(e.now), list(profiles.values())]
                    # Local pipe. A failed consumer invalidates the entire run.
                    for i, profile in profiles.items():
                        bridge._acknowledge(i, profile)
    finally:
        bridge.net.shutdown()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seeds", type=int, nargs="+", default=[3])
    parser.add_argument("--lunch-only", action="store_true")
    args = parser.parse_args()
    r = regions.load_korea()
    for seed in args.seeds:
        # Same population, minds and hours in both arms. Only the placement
        # of existing stops and sampling of returning visitors change.
        for arm in ("rotating", "neighbourhood"):
            p = population.build(r, 24_000, seed=seed)
            if arm == "neighbourhood":
                p.meta["lunch_revision"], p.lunch = meeting_places.load()
            cmd = ["node", Path(__file__).with_name("summarize-neighborhood.mjs"), arm, str(seed)]
            with subprocess.Popen(cmd, stdin=subprocess.PIPE, text=True, encoding="utf8") as proc:
                for row in observe(p, r, DaySchedule.for_regions(r), evening=not args.lunch_only):
                    proc.stdin.write(json.dumps(row, ensure_ascii=False) + "\n")
            if proc.returncode:
                raise SystemExit(proc.returncode)


if __name__ == "__main__":
    main()
