import sqlite3
import os
import sys
from contextlib import contextmanager


def _get_db_path() -> str:
    # Explicit override wins (tests, debugging a packaged build against a scratch DB).
    if os.environ.get('DJ_TRAINER_DB'):
        return os.environ['DJ_TRAINER_DB']
    # Frozen by PyInstaller: __file__ is inside a read-only bundle — use the user data dir.
    if getattr(sys, 'frozen', False):
        data_dir = os.path.join(os.path.expanduser('~'), 'Library', 'Application Support', 'DJ Trainer')
        os.makedirs(data_dir, exist_ok=True)
        return os.path.join(data_dir, 'dj_trainer.db')
    return os.path.join(os.path.dirname(__file__), 'dj_trainer.db')


DB_PATH = _get_db_path()


def init_db():
    with get_db() as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS midi_mappings (
                control_name TEXT PRIMARY KEY,
                midi_channel INTEGER NOT NULL,
                midi_type TEXT NOT NULL,
                midi_number INTEGER NOT NULL,
                midi_value INTEGER DEFAULT NULL,
                min_value INTEGER DEFAULT 0,
                max_value INTEGER DEFAULT 127
            );

            CREATE TABLE IF NOT EXISTS user_progress (
                lesson_id INTEGER PRIMARY KEY,
                completed INTEGER DEFAULT 0,
                best_score INTEGER DEFAULT 0,
                attempts INTEGER DEFAULT 0,
                stars INTEGER DEFAULT 0,
                completed_at TEXT
            );

            CREATE TABLE IF NOT EXISTS challenge_attempts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                lesson_id INTEGER NOT NULL,
                score INTEGER NOT NULL,
                stars INTEGER NOT NULL,
                xp_earned INTEGER NOT NULL,
                feedback TEXT,
                attempted_at TEXT DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS user_stats (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                total_xp INTEGER DEFAULT 0,
                level INTEGER DEFAULT 1,
                streak_days INTEGER DEFAULT 0,
                last_active TEXT,
                total_practice_seconds INTEGER DEFAULT 0
            );

            INSERT OR IGNORE INTO user_stats (id) VALUES (1);
        """)
        # Migration: add midi_value column to existing DBs
        try:
            conn.execute("ALTER TABLE midi_mappings ADD COLUMN midi_value INTEGER DEFAULT NULL")
            conn.commit()
        except Exception:
            pass
    repair_legacy_rows()


@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def get_all_mappings() -> dict:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM midi_mappings").fetchall()
        return {row["control_name"]: dict(row) for row in rows}


def delete_mapping(control_name: str):
    with get_db() as conn:
        conn.execute("DELETE FROM midi_mappings WHERE control_name = ?", (control_name,))


def save_mapping(control_name: str, midi_channel: int, midi_type: str, midi_number: int, midi_value: int | None = None):
    with get_db() as conn:
        conn.execute(
            """INSERT OR REPLACE INTO midi_mappings
               (control_name, midi_channel, midi_type, midi_number, midi_value)
               VALUES (?, ?, ?, ?, ?)""",
            (control_name, midi_channel, midi_type, midi_number, midi_value),
        )


def get_progress(lesson_id: int) -> dict | None:
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM user_progress WHERE lesson_id = ?", (lesson_id,)
        ).fetchone()
        return dict(row) if row else None


XP_MULTIPLIER = {3: 1.0, 2: 0.75, 1: 0.5, 0: 0.1}
REPLAY_XP_SHARE = 0.05  # practice XP for a replay that doesn't beat your best


def xp_for_attempt(base_xp: int, stars: int, prev_best_stars: int | None) -> int:
    """XP pays out per mastery tier once; replays that don't improve earn a token amount.

    prev_best_stars is None when the lesson has never been attempted.
    """
    earned_now = base_xp * XP_MULTIPLIER[stars]
    if prev_best_stars is None:
        return int(round(earned_now))
    already = base_xp * XP_MULTIPLIER[prev_best_stars]
    if earned_now > already:
        return int(round(earned_now - already))
    return int(round(base_xp * REPLAY_XP_SHARE))


def _next_streak(conn, today: str) -> int:
    row = conn.execute("SELECT streak_days, last_active FROM user_stats WHERE id = 1").fetchone()
    last = (row["last_active"] or "")[:10]
    if last == today:
        return max(1, row["streak_days"] or 0)
    yesterday = conn.execute("SELECT date(?, '-1 day')", (today,)).fetchone()[0]
    if last == yesterday:
        return (row["streak_days"] or 0) + 1
    return 1


def record_attempt(lesson_id: int, score: int, stars: int, base_xp: int,
                   practice_seconds: float = 0, feedback: list | None = None,
                   today: str | None = None) -> dict:
    """Persist one finished challenge: progress, attempt log, XP, streak, practice time.

    Returns {"xp_earned", "total_xp", "level", "streak_days", "best_stars", "improved"}.
    """
    import json
    with get_db() as conn:
        today = today or conn.execute("SELECT date('now', 'localtime')").fetchone()[0]
        existing = conn.execute(
            "SELECT best_score, stars FROM user_progress WHERE lesson_id = ?", (lesson_id,)
        ).fetchone()
        prev_stars = (existing["stars"] or 0) if existing else None
        xp = xp_for_attempt(base_xp, stars, prev_stars)

        if existing:
            best = max(existing["best_score"], score)
            best_stars = max(prev_stars, stars)
            conn.execute(
                """UPDATE user_progress SET best_score=?, stars=?, attempts=attempts+1, completed=?,
                   completed_at=CASE WHEN completed_at IS NULL AND ? > 0 THEN datetime('now')
                                     ELSE completed_at END
                   WHERE lesson_id=?""",
                (best, best_stars, 1 if best_stars > 0 else 0, stars, lesson_id),
            )
        else:
            best_stars = stars
            conn.execute(
                """INSERT INTO user_progress (lesson_id, completed, best_score, attempts, stars, completed_at)
                   VALUES (?, ?, ?, 1, ?, CASE WHEN ? > 0 THEN datetime('now') END)""",
                (lesson_id, 1 if stars > 0 else 0, score, stars, stars),
            )

        conn.execute(
            "INSERT INTO challenge_attempts (lesson_id, score, stars, xp_earned, feedback) VALUES (?, ?, ?, ?, ?)",
            (lesson_id, score, stars, xp, json.dumps(feedback or [])),
        )

        streak = _next_streak(conn, today)
        conn.execute(
            """UPDATE user_stats SET total_xp = total_xp + ?, streak_days = ?, last_active = ?,
               total_practice_seconds = total_practice_seconds + ? WHERE id = 1""",
            (xp, streak, today, int(round(practice_seconds))),
        )
        row = dict(conn.execute("SELECT * FROM user_stats WHERE id = 1").fetchone())
        level = max(1, row["total_xp"] // 500 + 1)
        if level != row["level"]:
            conn.execute("UPDATE user_stats SET level = ? WHERE id = 1", (level,))
        return {
            "xp_earned": xp,
            "total_xp": row["total_xp"],
            "level": level,
            "streak_days": streak,
            "best_stars": best_stars,
            "improved": prev_stars is None or stars > prev_stars,
        }


def save_mappings_bulk(mappings: dict[str, dict], overwrite: bool = False) -> int:
    """Insert many mappings. Without overwrite, existing control names are kept. Returns rows written."""
    verb = "INSERT OR REPLACE" if overwrite else "INSERT OR IGNORE"
    written = 0
    with get_db() as conn:
        for name, m in mappings.items():
            cur = conn.execute(
                f"""{verb} INTO midi_mappings (control_name, midi_channel, midi_type, midi_number, midi_value)
                    VALUES (?, ?, ?, ?, ?)""",
                (name, m["midi_channel"], m["midi_type"], m["midi_number"], m.get("midi_value")),
            )
            written += cur.rowcount
    return written


def repair_legacy_rows():
    """Fix rows written by older versions (literal "datetime('now')" in completed_at)."""
    with get_db() as conn:
        conn.execute(
            "UPDATE user_progress SET completed_at = NULL WHERE completed_at = 'datetime(''now'')'"
        )


def get_stats() -> dict:
    with get_db() as conn:
        row = conn.execute("SELECT * FROM user_stats WHERE id = 1").fetchone()
        return dict(row) if row else {}


def get_recent_attempts(limit: int = 20) -> list[dict]:
    """Most recent finished challenges, newest first (feedback JSON decoded)."""
    import json
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, lesson_id, score, stars, xp_earned, feedback, attempted_at "
            "FROM challenge_attempts ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()
    out = []
    for r in rows:
        d = dict(r)
        try:
            d["feedback"] = json.loads(d["feedback"] or "[]")
        except ValueError:
            d["feedback"] = []
        out.append(d)
    return out


def get_all_progress() -> dict:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM user_progress").fetchall()
        return {row["lesson_id"]: dict(row) for row in rows}
