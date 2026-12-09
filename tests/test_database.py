from backend import database as db


def stats():
    return db.get_stats()


def test_completed_at_is_a_real_timestamp(fresh_db):
    db.record_attempt(2, 95, 3, 100)
    row = db.get_progress(2)
    assert row["completed_at"] and row["completed_at"][:2] == "20"


def test_first_completion_date_is_kept(fresh_db):
    db.record_attempt(2, 60, 1, 100)
    first = db.get_progress(2)["completed_at"]
    with db.get_db() as conn:
        conn.execute("UPDATE user_progress SET completed_at='2020-01-01 00:00:00'")
    db.record_attempt(2, 95, 3, 100)
    assert db.get_progress(2)["completed_at"] == "2020-01-01 00:00:00" and first


def test_failed_first_attempt_has_no_completion(fresh_db):
    db.record_attempt(3, 20, 0, 100)
    assert db.get_progress(3)["completed_at"] is None


def test_xp_pays_per_tier_once_then_replays_are_small(fresh_db):
    assert db.record_attempt(2, 55, 1, 100)["xp_earned"] == 50
    assert db.record_attempt(2, 95, 3, 100)["xp_earned"] == 50   # 100 - 50 already paid
    assert db.record_attempt(2, 95, 3, 100)["xp_earned"] == 5    # replay
    assert db.record_attempt(2, 10, 0, 100)["xp_earned"] == 5
    assert stats()["total_xp"] == 110


def test_progress_never_regresses(fresh_db):
    db.record_attempt(2, 95, 3, 100)
    db.record_attempt(2, 10, 0, 100)
    p = db.get_progress(2)
    assert p["stars"] == 3 and p["completed"] == 1 and p["attempts"] == 2 and p["best_score"] == 95


def test_attempts_are_logged(fresh_db):
    db.record_attempt(2, 95, 3, 100, feedback=[{"x": 1}])
    with db.get_db() as conn:
        rows = conn.execute("SELECT * FROM challenge_attempts").fetchall()
    assert len(rows) == 1 and rows[0]["feedback"] == '[{"x": 1}]'


def test_streak_and_practice_time(fresh_db):
    db.record_attempt(2, 95, 3, 100, practice_seconds=30.4, today="2026-12-01")
    db.record_attempt(2, 95, 3, 100, practice_seconds=10, today="2026-12-01")
    assert stats()["streak_days"] == 1
    db.record_attempt(2, 95, 3, 100, today="2026-12-02")
    assert stats()["streak_days"] == 2
    db.record_attempt(2, 95, 3, 100, today="2026-12-05")
    assert stats()["streak_days"] == 1
    assert stats()["total_practice_seconds"] == 40


def test_level_from_xp(fresh_db):
    r = db.record_attempt(9, 95, 3, 600)
    assert r["level"] == 2 and stats()["level"] == 2


def test_legacy_completed_at_repaired(fresh_db):
    with db.get_db() as conn:
        conn.execute("INSERT INTO user_progress (lesson_id, completed, stars, completed_at) "
                     "VALUES (1, 1, 3, 'datetime(''now'')')")
    db.init_db()
    assert db.get_progress(1)["completed_at"] is None


def test_bulk_mappings_respect_existing(fresh_db):
    db.save_mapping("crossfader", 3, "control_change", 99)
    db.save_mappings_bulk({"crossfader": {"midi_channel": 16, "midi_type": "control_change", "midi_number": 8},
                           "x": {"midi_channel": 1, "midi_type": "note_on", "midi_number": 1}})
    m = db.get_all_mappings()
    assert m["crossfader"]["midi_channel"] == 3 and "x" in m
