import os
import sys

# Must be set before backend.main is imported: no hardware threads, dev endpoints on.
os.environ.setdefault("DJ_TRAINER_NO_MIDI", "1")
os.environ.setdefault("DJ_TRAINER_DEV", "1")

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest  # noqa: E402

from backend import database  # noqa: E402


@pytest.fixture
def fresh_db(tmp_path, monkeypatch):
    path = tmp_path / "test.db"
    monkeypatch.setattr(database, "DB_PATH", str(path))
    database.init_db()
    return path
