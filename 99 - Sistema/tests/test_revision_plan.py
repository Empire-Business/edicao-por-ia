"""Offline unit tests for the experimental revision planner. No jobs or services."""
import copy
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from revision_plan import describe, patch_text, plan, validate


def fixture():
    return {
        "schema_version": 1, "fps": 30, "duration_frames": 1800,
        "chunk_frames": 60, "context_frames": 0,
        "renderer_sha256": "a" * 64, "settings_sha256": "b" * 64,
        "layers": [
            {"id": "video", "kind": "media", "start": 0, "end": 1800,
             "dependency_sha256": "c" * 64, "props": {}},
            {"id": "caption-1", "kind": "caption", "start": 360, "end": 420,
             "dependency_sha256": "d" * 64,
             "props": {"text": "Antes", "size_percent": 6, "y_percent": 75, "color": "#ffffff"}},
            {"id": "caption-2", "kind": "caption", "start": 900, "end": 960,
             "dependency_sha256": "e" * 64,
             "props": {"text": "Preservar", "size_percent": 6, "y_percent": 75, "color": "#ffffff"}},
        ],
    }


def request(doc, **changes):
    return {"base_revision": describe(doc)["revision"], "layer_id": "caption-1", "changes": changes}


class RevisionTest(unittest.TestCase):
    def test_local_edit_preserves_everything_else(self):
        original = fixture()
        saved = copy.deepcopy(original)
        new = patch_text(original, request(original, text="Depois"))
        self.assertEqual(original, saved)
        self.assertEqual(new["layers"][0], original["layers"][0])
        self.assertEqual(new["layers"][2], original["layers"][2])
        result = plan(original, new)
        self.assertEqual(result["render_frames"], 60)
        self.assertEqual([r["start"] for r in result["chunks"] if r["action"] == "render"], [360])
        self.assertFalse(result["cache_verified"])
        self.assertFalse(result["export_approved"])

    def test_halo_includes_neighbors(self):
        old = fixture()
        old["context_frames"] = 1
        new = patch_text(old, request(old, color="#ff0000"))
        self.assertEqual([r["start"] for r in plan(old, new)["chunks"] if r["action"] == "render"],
                         [300, 360, 420])

    def test_global_settings_invalidate_all(self):
        old = fixture()
        new = copy.deepcopy(old)
        new["settings_sha256"] = "f" * 64
        self.assertEqual(plan(old, new)["render_frames"], 1800)

    def test_noop(self):
        doc = fixture()
        new = patch_text(doc, request(doc, text="Antes"))
        self.assertEqual(plan(doc, new)["render_frames"], 0)

    def test_stale_and_forbidden_patch(self):
        doc = fixture()
        update = request(doc, text="Depois")
        new = patch_text(doc, update)
        with self.assertRaises(ValueError):
            patch_text(new, update)
        with self.assertRaises(ValueError):
            patch_text(doc, request(doc, start=4))
        with self.assertRaises(ValueError):
            patch_text(doc, request(doc, color="url(https://bad.example)"))
        with self.assertRaises(ValueError):
            patch_text(doc, {**update, "layer_id": "video"})

    def test_invalid_schema(self):
        doc = fixture()
        doc["layers"][1]["end"] = 9000
        with self.assertRaises(ValueError):
            validate(doc)


if __name__ == "__main__":
    unittest.main()
