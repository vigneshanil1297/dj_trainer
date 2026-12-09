import sqlite3
import os
import sys
from contextlib import contextmanager


def _get_db_path() -> str:
    # When frozen by PyInstaller, __file__ is inside read-only bundle — use user data dir instead
    if getattr(sys, 'frozen', False):
        data_dir = os.path.join(os.path.expanduser('~'), 'Library', 'Application Support', 'DJ Trainer')
        os.makedirs(data_dir, exist_ok=True)
        return os.path.join(data_dir, 'dj_trainer.db')
    # Dev: use DJ_TRAINER_DB env var if set, else alongside this file
    return os.environ.get('DJ_TRAINER_DB', os.path.join(os.path.dirname(__file__), 'dj_trainer.db'))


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


def upsert_progress(lesson_id: int, score: int, stars: int):
    with get_db() as conn:
        existing = conn.execute(
            "SELECT best_score, attempts, stars FROM user_progress WHERE lesson_id = ?",
            (lesson_id,),
        ).fetchone()
        if existing:
            best = max(existing["best_score"], score)
            best_stars = max(existing["stars"] if existing["stars"] else 0, stars)
            conn.execute(
                """UPDATE user_progress SET best_score=?, stars=?, attempts=attempts+1,
                   completed=?, completed_at=CASE WHEN ? > 0 THEN datetime('now') ELSE completed_at END
                   WHERE lesson_id=?""",
                (best, best_stars, 1 if best_stars > 0 else 0, stars, lesson_id),
            )
        else:
            conn.execute(
                """INSERT INTO user_progress (lesson_id, completed, best_score, attempts, stars, completed_at)
                   VALUES (?, ?, ?, 1, ?, ?)""",
                (lesson_id, 1 if stars > 0 else 0, score, stars, "datetime('now')" if stars > 0 else None),
            )


def add_xp(amount: int) -> dict:
    with get_db() as conn:
        conn.execute(
            "UPDATE user_stats SET total_xp = total_xp + ?, last_active = datetime('now') WHERE id = 1",
            (amount,),
        )
        row = conn.execute("SELECT * FROM user_stats WHERE id = 1").fetchone()
        stats = dict(row)
        new_level = max(1, stats["total_xp"] // 500 + 1)
        if new_level != stats["level"]:
            conn.execute("UPDATE user_stats SET level = ? WHERE id = 1", (new_level,))
            stats["level"] = new_level
        return stats


def get_stats() -> dict:
    with get_db() as conn:
        row = conn.execute("SELECT * FROM user_stats WHERE id = 1").fetchone()
        return dict(row) if row else {}


def get_all_progress() -> dict:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM user_progress").fetchall()
        return {row["lesson_id"]: dict(row) for row in rows}
