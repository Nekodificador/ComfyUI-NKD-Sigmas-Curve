"""Self-check for copying presets saved by older versions (temp folders only).

    python tests/test_preset_migration.py
"""

import importlib.util
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAME = "nkd_sigma_curve_presets.json"


def _load():
    sys.path.insert(0, os.path.dirname(os.path.dirname(ROOT)))
    spec = importlib.util.spec_from_file_location(
        "nkd_sigma_curve", os.path.join(ROOT, "nkd_sigma_curve.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def demo():
    migrate = _load().migrate_presets

    def put(path, data):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(data if isinstance(data, str) else json.dumps(data, ensure_ascii=False))

    def text(path):
        with open(path, encoding="utf-8") as f:
            return f.read()

    old = [{"name": "Señal", "tension": 1.7}, {"name": "Beta", "tension": 1}]

    with tempfile.TemporaryDirectory() as d:  # nothing to migrate: nothing created
        migrate(d)
        assert os.listdir(d) == []

    with tempfile.TemporaryDirectory() as d:
        legacy, new = os.path.join(d, NAME), os.path.join(d, "default", NAME)
        put(legacy, old)
        before = text(legacy)
        migrate(d)
        assert json.loads(text(new)) == old and text(legacy) == before
        put(new, old[:1])  # the user deletes a migrated preset: it stays deleted
        migrate(d)
        assert json.loads(text(new)) == old[:1]

    with tempfile.TemporaryDirectory() as d:  # new file already there: it wins, the rest is added
        new = os.path.join(d, "default", NAME)
        put(os.path.join(d, NAME), old)
        put(new, [{"name": "beta", "tension": 9}, {"name": "Mine"}])
        migrate(d)
        assert json.loads(text(new)) == [{"name": "beta", "tension": 9}, {"name": "Mine"}, old[0]]

    for broken in ("{oops", '{"a": 1}'):  # unreadable on either side: touch nothing, retry next start
        with tempfile.TemporaryDirectory() as d:
            legacy, new = os.path.join(d, NAME), os.path.join(d, "default", NAME)
            put(legacy, old)
            put(new, broken)
            migrate(d)
            assert text(new) == broken and os.listdir(os.path.dirname(new)) == [NAME]
            put(new, [])
            migrate(d)
            assert json.loads(text(new)) == old
        with tempfile.TemporaryDirectory() as d:
            put(os.path.join(d, NAME), broken)
            migrate(d)
            assert os.listdir(d) == [NAME]

    with tempfile.TemporaryDirectory() as d:  # multi-user server: the shared list reaches everyone
        put(os.path.join(d, NAME), old)
        put(os.path.join(d, "users.json"), {"ana_1": "ana", "gone_2": "gone"})
        os.makedirs(os.path.join(d, "ana_1"))
        migrate(d)
        assert json.loads(text(os.path.join(d, "ana_1", NAME))) == old
        assert not os.path.exists(os.path.join(d, "gone_2"))

    print("preset migration OK")


if __name__ == "__main__":
    demo()
