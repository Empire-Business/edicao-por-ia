"""Experimental, side-effect-free revision contract. Does not render or authorize remote calls."""
from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
from pathlib import Path

HEX = re.compile(r"[0-9a-f]{64}\Z")
ID = re.compile(r"[A-Za-z0-9_-]{1,80}\Z")
COLOR = re.compile(r"#[0-9a-fA-F]{6}\Z")
PROJECT_KEYS = {"schema_version", "fps", "duration_frames", "chunk_frames",
                "context_frames", "renderer_sha256", "settings_sha256", "layers"}
LAYER_KEYS = {"id", "kind", "start", "end", "dependency_sha256", "props"}
TEXT_KEYS = {"text", "size_percent", "y_percent", "color"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def integer(value, low, high, label):
    require(type(value) is int and low <= value <= high, "Invalid " + label)


def digest(value):
    data = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"),
                      allow_nan=False).encode("utf-8")
    return hashlib.sha256(data).hexdigest()


def valid_hash(value):
    return isinstance(value, str) and HEX.fullmatch(value) is not None


def validate(doc):
    require(isinstance(doc, dict) and set(doc) == PROJECT_KEYS, "Invalid project fields")
    integer(doc["schema_version"], 1, 1, "schema_version")
    integer(doc["fps"], 1, 120, "fps (integer)")
    integer(doc["duration_frames"], 1, 216000, "duration_frames")
    integer(doc["chunk_frames"], 1, doc["duration_frames"], "chunk_frames")
    integer(doc["context_frames"], 0, doc["duration_frames"], "context_frames")
    require(valid_hash(doc["renderer_sha256"]) and valid_hash(doc["settings_sha256"]),
            "Missing renderer/settings content hash")
    layers = doc["layers"]
    require(isinstance(layers, list) and len(layers) <= 20000, "Invalid layers")
    seen = set()
    for layer in layers:
        require(isinstance(layer, dict) and set(layer) == LAYER_KEYS, "Invalid layer fields")
        lid = layer["id"]
        require(isinstance(lid, str) and ID.fullmatch(lid) and lid not in seen, "Invalid/duplicate layer ID")
        seen.add(lid)
        integer(layer["start"], 0, doc["duration_frames"] - 1, "start")
        integer(layer["end"], layer["start"] + 1, doc["duration_frames"], "end")
        require(valid_hash(layer["dependency_sha256"]), "Missing layer dependency hash")
        kind, props = layer["kind"], layer["props"]
        require(kind in ("caption", "text", "media", "audio", "effect"), "Unknown layer kind")
        require(isinstance(props, dict), "Invalid props")
        if kind in ("caption", "text"):
            require(set(props) == TEXT_KEYS, "Invalid text props")
            require(isinstance(props["text"], str) and len(props["text"]) <= 2000, "Invalid text")
            integer(props["size_percent"], 1, 20, "size_percent")
            integer(props["y_percent"], 0, 100, "y_percent")
            require(isinstance(props["color"], str) and COLOR.fullmatch(props["color"]), "Invalid color")
        else:
            # Non-text rendering instructions are opaque: their complete content hash is mandatory.
            require(not props, "Non-text props belong in the dependency hash")
    return doc


def describe(doc):
    validate(doc)
    return {"revision": digest(doc), "project": doc}


def patch_text(doc, request):
    """Return a new project, never change the original or any other layer."""
    validate(doc)
    require(isinstance(request, dict) and set(request) == {"base_revision", "layer_id", "changes"},
            "Invalid patch fields")
    require(request["base_revision"] == digest(doc), "Stale revision; reopen current project")
    changes = request["changes"]
    require(isinstance(changes, dict) and bool(changes) and set(changes) <= TEXT_KEYS,
            "Only explicit text properties can be changed")
    result = copy.deepcopy(doc)
    target = next((layer for layer in result["layers"] if layer["id"] == request["layer_id"]), None)
    require(target is not None and target["kind"] in ("caption", "text"), "Unknown or non-text target")
    target["props"].update(changes)
    validate(result)
    return result


def chunks(doc):
    """Conservative fingerprints. A match is only a cache candidate, not verified media."""
    validate(doc)
    settings = {k: v for k, v in doc.items() if k != "layers"}
    total, step, halo = doc["duration_frames"], doc["chunk_frames"], doc["context_frames"]
    # Prevent pathological projects from exhausting memory/time in the experimental planner.
    require((total + step - 1) // step * max(1, len(doc["layers"])) <= 2_000_000,
            "Project exceeds planner work bound; use larger chunks or split the job")
    result = []
    for start in range(0, total, step):
        end = min(start + step, total)
        # Include transitions/filter history explicitly via context_frames. Unknown/global
        # dependencies must be represented by settings_sha256 or a full-duration layer.
        layers = [layer for layer in doc["layers"]
                  if layer["start"] < end + halo and layer["end"] > start - halo]
        key = digest({"settings": settings, "start": start, "end": end, "layers": layers})
        result.append({"start": start, "end": end, "key": key})
    return result


def plan(before, after):
    previous = {(row["start"], row["end"]): row["key"] for row in chunks(before)}
    entries = []
    for row in chunks(after):
        same = previous.get((row["start"], row["end"])) == row["key"]
        entries.append({**row, "action": "candidate_reuse" if same else "render"})
    return {"schema_version": 1, "base_revision": digest(before), "revision": digest(after),
            "chunks": entries, "render_frames": sum(r["end"] - r["start"] for r in entries
                                                   if r["action"] == "render"),
            "cache_verified": False, "export_approved": False}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    d = sub.add_parser("describe")
    d.add_argument("project", type=Path)
    p = sub.add_parser("patch")
    p.add_argument("project", type=Path)
    p.add_argument("request", type=Path)
    args = parser.parse_args()
    doc = json.loads(args.project.read_text(encoding="utf-8"))
    if args.command == "describe":
        result = describe(doc)
    else:
        request = json.loads(args.request.read_text(encoding="utf-8"))
        updated = patch_text(doc, request)
        result = {"project": updated, "plan": plan(doc, updated)}
    print(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
