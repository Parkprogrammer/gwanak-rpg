"""Align Chrome trace, sampled stack and game timestamps. Run after node tools/profile/motion.cjs OUTPUT_DIR."""

import argparse
import bisect
import collections
import json
import math
import pathlib
import statistics
from urllib.parse import urlparse

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("dir", type=pathlib.Path)
parser.add_argument("--inertia", action="store_true", help="Validate the input sweep with release inertia enabled and report the actual camera angle")
args = parser.parse_args()
out = args.dir


def load(name):
    with (out / name).open() as f:
        return json.load(f)


detail, control = load("detail.json"), load("control.json")
trace = load("trace.json")["traceEvents"]
cpu = load("detail.cpuprofile")


def anchor(name):
    return next(e for e in trace if e["name"] == "gw-motion-" + name)


marks = [anchor(n) for n in ("A", "B")]
offsets = [e["ts"] / 1000 - detail["marks"][n] for e, n in zip(marks, ("A", "B"))]
offset = offsets[0]
if abs(offsets[0] - offsets[1]) > 0.15:
    raise ValueError("Trace and page clocks diverged")
if not marks[0]["ts"] <= cpu["startTime"] < marks[1]["ts"] <= cpu["endTime"]:
    raise ValueError("CPU profile clock not aligned with trace")

# An interval is assigned to the highest-priority owner. Where owners coincide
# (e.g. nested GC phases) only their union is charged. Everything is renderer-main wall time.
priority = [
    "gc",
    "shader",
    "upload",
    "otherGL",
    "build",
    "renderer",
    "simulation",
    "gameSceneHud",
    "browserRender",
    "otherCallback",
    "otherTask",
    "noMainTask",
]
rank = {k: i for i, k in enumerate(priority)}
spans = []


def span(a, b, kind, label):
    if b > a:
        spans.append((a, b, kind, label))


def shader_call(name):
    return any(k in name for k in ("Program", "Shader", "Uniform", "AttribLocation", "ActiveAttrib"))


for f in detail["frames"]:
    if not all(k in f for k in ("sim", "renderStart", "renderEnd", "end")):
        continue
    span(f["start"], f["sim"], "simulation", "simStep/playerStep/frame hooks")
    span(f["sim"], f["renderStart"], "gameSceneHud", "poses, camera, effects, lighting")
    span(f["renderStart"], f["renderEnd"], "renderer", "renderer.render residual")
    span(f["renderEnd"], f["end"], "gameSceneHud", "HUD, minimap")
for name, a, duration in detail["buildSpans"]:
    span(a, a + duration, "build", name)
for a, b, name in detail["gl"]:
    if shader_call(name):
        kind = "shader"
    elif any(
        k in name.lower() for k in ("tex", "bufferdata", "buffersubdata", "mipmap")
    ):
        kind = "upload"
    else:
        kind = "otherGL"
    span(a, b, kind, name)
input_edges = sorted(
    (e["ts"] / 1000 - offset, e.get("args", {}).get("data", {}).get("type"))
    for e in trace
    if e["tid"] == marks[0]["tid"]
    and e["pid"] == marks[0]["pid"]
    and e["name"] == "EventDispatch"
    and e.get("args", {}).get("data", {}).get("type")
    in ("pointerdown", "pointerup", "keydown", "keyup")
)
main = [
    e
    for e in trace
    if e["tid"] == marks[0]["tid"]
    and e["pid"] == marks[0]["pid"]
    and e.get("dur", 0) > 0
]
for e in main:
    a = e["ts"] / 1000 - offset
    b = a + e["dur"] / 1000
    name = e["name"]
    if name.startswith("V8.GC") or name in ("MajorGC", "MinorGC"):
        span(a, b, "gc", "V8 GC")
    elif name in (
        "UpdateLayoutTree",
        "Layout",
        "PrePaint",
        "Paint",
        "UpdateLayer",
        "Layerize",
        "Commit",
        "Decode Image",
        "Decode LazyPixelRef",
    ):
        span(a, b, "browserRender", name)
    elif name in ("FunctionCall", "EvaluateScript"):
        data = e.get("args", {}).get("data", {})
        fname = pathlib.PurePosixPath(urlparse(data.get("url", "")).path).name
        span(a, b, "otherCallback", fname + ":" + data.get("functionName", "(script)"))
    elif name == "RunTask":
        span(a, b, "otherTask", name)

# Slice all intervals once and look up the winning exclusive owner for each piece.
# No profiler sample is extrapolated to unsampled time. Samples are used only as stack evidence.
events = []
for i, (a, b, kind, label) in enumerate(spans):
    events += [(a, 1, i), (b, -1, i)]
events.sort()
active = set()
pieces = []


def addpiece(a, b, kind, label):
    if pieces and pieces[-1][1] == a and pieces[-1][2:] == (kind, label):
        pieces[-1] = (pieces[-1][0], b, kind, label)
    else:
        pieces.append((a, b, kind, label))


last = None
for at, delta, ident in events:
    if last is not None and last < at:
        if active:
            # For nested events of the same category keep the innermost one.
            k = min(
                active, key=lambda i: (rank[spans[i][2]], spans[i][1] - spans[i][0], i)
            )
            kind, label = spans[k][2:]
        else:
            kind, label = "noMainTask", "no renderer-main task"
        addpiece(last, at, kind, label)
    if delta == 1:
        active.add(ident)
    else:
        active.remove(ident)
    last = at
starts = [p[0] for p in pieces]
node_by_id = {node["id"]: node for node in cpu["nodes"]}
parent = {
    child: node["id"] for node in cpu["nodes"] for child in node.get("children", [])
}


def describe(i):
    fr = node_by_id[i]["callFrame"]
    url = pathlib.PurePosixPath(urlparse(fr["url"]).path).name
    return (url + ":" if url else "") + (fr["functionName"] or "(anonymous)")


sample_points, sample_ids = [], []
t = cpu["startTime"]
for ident, delta in zip(cpu["samples"], cpu["timeDeltas"]):
    t += delta
    sample_points.append(t / 1000 - offset)
    sample_ids.append(ident)
# Some Chrome profiles contain retroactive samples (negative timeDeltas). Keep ids paired when sorting.
sample_points, sample_ids = map(list, zip(*sorted(zip(sample_points, sample_ids))))


def profile(a, b):
    counts = collections.Counter()
    owners = collections.Counter()
    for idx in sample_ids[
        bisect.bisect_left(sample_points, a) : bisect.bisect_left(sample_points, b)
    ]:
        counts[describe(idx)] += 1
        chain = []
        while idx in parent and len(chain) < 30:
            chain.append(describe(idx))
            idx = parent[idx]
        if chain:
            owners[" < ".join(chain[:5])] += 1
    return {
        "n": sum(counts.values()),
        "leaf": counts.most_common(8),
        "stacks": owners.most_common(6),
    }


def frame_times(a, b):
    by, labels = collections.Counter(), collections.Counter()
    for i in range(max(0, bisect.bisect_right(starts, a) - 1), len(pieces)):
        start, stop, kind, label = pieces[i]
        if start >= b:
            break
        amount = min(stop, b) - max(start, a)
        if amount > 0:
            by[kind] += amount
            labels[(kind, label)] += amount
    if abs(sum(by.values()) - (b - a)) > 0.001:
        raise RuntimeError("Uncovered frame interval")
    return by, labels


def dissect(f, end):
    a, b = f["start"], end
    by, labels = frame_times(a, b)
    return {
        "stage": f["stage"],
        "start": a,
        "end": b,
        "gapMs": b - a,
        "exclusive": {
            k: {"ms": v, "pct": 100 * v / (b - a)}
            for k, v in sorted(by.items(), key=lambda x: -x[1])
        },
        "inclusiveRenderMs": f["renderEnd"] - f["renderStart"],
        "mostRecentInputEdgeAtFrameEntry": next(
            (kind for t, kind in reversed(input_edges) if t <= a), None
        ),
        "labels": [[k, n, round(ms, 3)] for (k, n), ms in labels.most_common(12)],
        "sampledCpu": profile(a, b),
    }


def dist(values):
    values = sorted(values)
    return {
        "n": len(values),
        "p50": statistics.median(values),
        "p95": values[math.ceil(0.95 * len(values)) - 1],
        "max": values[-1],
        "over33ms": sum(x > 33.3333 for x in values),
        "over50ms": sum(x > 50 for x in values),
    }


def is_audio_unlock(event):
    data = event.get("args", {}).get("data", {})
    return (event["name"] == "FunctionCall" and data.get("functionName") == "unlock"
            and urlparse(data.get("url", "")).path.endswith("/audio.js"))


audio_unlocks = sorted((e for e in main if is_audio_unlock(e)), key=lambda e: e["ts"])


def turn_calls(start, end):
    # Use stage marks so queries on a frame straddling a stage change are visible.
    # motion.cjs records individual GL calls lasting at least 0.2 ms.
    queries = collections.defaultdict(list)
    for a, b, name in detail["gl"]:
        if start <= a < end and shader_call(name):
            queries[name].append(b - a)

    unlocks = [e for e in audio_unlocks if start <= e["ts"] / 1000 - offset < end]
    first = unlocks[0] if unlocks else None
    return {
        "shaderCalls": {
            name: {"count": len(times), "sumMs": round(sum(times), 3), "longestMs": round(max(times), 3)}
            for name, times in sorted(queries.items())
        },
        "audioUnlockCalls": len(unlocks),
        "firstAudioUnlock": {
            "wallMs": first["dur"] / 1000,
            "threadMs": first["tdur"] / 1000 if "tdur" in first else None,
        } if first else None,
    }


def phase_summary(run):
    frames = run["frames"]
    summary = {}
    for (phase, start), (_, end) in zip(run["points"], run["points"][1:]):
        if not any(phase.endswith(x) for x in ["-right", "-left", "-walk"]):
            continue
        entries = [
            (f, frames[i + 1])
            for i, f in enumerate(frames[:-1])
            if f["stage"] == phase == frames[i + 1]["stage"]
        ]
        if not entries:
            raise ValueError("Missing phase: " + phase)
        sizes = [v["start"] - u["start"] for u, v in entries]
        first = entries[0][0]
        last = entries[-1][1]

        def angle(f1, f2):
            yaw = f2["direction"] - f1["direction"]
            return math.degrees(math.atan2(math.sin(yaw), math.cos(yaw)))

        summary[phase] = {
            **dist(sizes),
            "worldCameraAngleDeg": sum(angle(u, v) for u, v in entries),
            "rawYawDeltaDeg": math.degrees(last["yaw"] - first["yaw"]),
            "playerDistance": math.dist(
                [first["x"], first["z"]], [last["x"], last["z"]]
            ),
        }
        if phase.endswith("walk"):
            assert summary[phase]["playerDistance"] > 8
        else:
            rotation = summary[phase]["worldCameraAngleDeg"] * (-1 if phase.endswith("right") else 1)
            if args.inertia:
                # Each of the two half-turns can coast after mouse-up (7 rad/s,
                # damping 10/s). Check the measured direction and the orbit itself.
                assert 355 < rotation < 455 and abs(abs(summary[phase]["rawYawDeltaDeg"]) - rotation) < 5
            else:
                assert abs(rotation - 360) < 5
        if run is detail:
            summary[phase]["calls"] = turn_calls(start, end)
            ordered = sorted(
                entries, key=lambda pair: pair[1]["start"] - pair[0]["start"]
            )
            summary[phase]["worst"] = dissect(ordered[-1][0], ordered[-1][1]["start"])
            summary[phase]["medianFrame"] = dissect(
                ordered[len(ordered) // 2][0], ordered[len(ordered) // 2][1]["start"]
            )
            # Include observed distribution of owners across this phase, weighting wall milliseconds.
            totals = collections.Counter()
            for f, nxt in entries:
                by, _ = frame_times(f["start"], nxt["start"])
                totals.update(by)
            summary[phase]["combinedMs"] = dict(totals)
    return summary


def resource_events():
    # Include blob URLs as well as HTTP. A response without a recorded send
    # began before this trace and stays in flight until its ResourceFinish.
    names = {"ResourceSendRequest", "ResourceReceiveResponse", "ResourceReceivedData", "ResourceFinish"}
    return sorted(
        (e["ts"] / 1000 - offset, e["name"], e["args"]["data"]["requestId"])
        for e in trace
        if e["pid"] == marks[0]["pid"] and e["name"] in names
        and "requestId" in e.get("args", {}).get("data", {})
    )


resources = resource_events()


def resource_activity(frame):
    first_event = {}
    for _, name, request in resources:
        first_event.setdefault(request, name)
    active = {request for request, name in first_event.items() if name != "ResourceSendRequest"}
    during = collections.Counter()
    for t, name, request in resources:
        if t >= frame["end"]:
            break
        if t >= frame["start"]:
            during[name] += 1
        elif name == "ResourceFinish":
            active.discard(request)
        elif name == "ResourceSendRequest":
            active.add(request)
    return {"trackedRequestsAtFrameStart": len(active), "eventsInFrame": sum(during.values()),
            "eventsByType": dict(during)}


result = {
    "revision": detail["revision"],
    "gpu": detail["gpu"],
    "chrome": detail["version"],
    "alignment": {
        "markOffsetDifferenceMs": offsets[1] - offsets[0],
        "samplePeriodUs": 700,
        "thresholdGlMs": 0.2,
    },
    "detail": phase_summary(detail),
    "control": phase_summary(control),
    "errors": detail["errors"] + control["errors"],
}
for phase in result["detail"].values():
    phase["worst"]["resourceActivity"] = resource_activity(phase["worst"])
(out / "result.json").write_text(json.dumps(result, indent=2) + "\n")
for k, measured in result["detail"].items():
    ctl = result["control"][k]
    w = measured["worst"]
    print(
        k,
        "detail/control p95 max",
        *[round(x, 1) for x in (measured["p95"], measured["max"], ctl["p95"], ctl["max"])],
        "world angle",
        round(measured["worldCameraAngleDeg"]),
        "walk",
        round(measured["playerDistance"], 1),
    )
    print(
        " ",
        [
            (k, round(v["ms"], 1), round(v["pct"], 1))
            for k, v in w["exclusive"].items()
            if v["ms"] >= 0.1
        ],
        w["labels"][:3],
    )
