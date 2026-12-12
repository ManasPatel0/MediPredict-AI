from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import settings

connect_args = (
    {"check_same_thread": False}
    if settings.DATABASE_URL.startswith("sqlite")
    else {}
)

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

Base = declarative_base()


def _migrate_sqlite_schema() -> None:
    """Safely upgrade existing SQLite tables while preserving all stored rows."""
    if not settings.DATABASE_URL.startswith("sqlite"):
        return

    with engine.begin() as conn:
        user_cols = {
            row[1]: row for row in conn.execute(text("PRAGMA table_info(users)")).fetchall()
        }
        if user_cols and "created_at" not in user_cols:
            conn.execute(text("ALTER TABLE users ADD COLUMN created_at DATETIME"))

        pred_cols = {
            row[1]: row
            for row in conn.execute(text("PRAGMA table_info(predictions)")).fetchall()
        }
        if not pred_cols:
            return

        # Rebuild predictions table only if confidence is still NOT NULL
        # or if core upgraded columns are missing.
        confidence_info = pred_cols.get("confidence")
        confidence_is_notnull = bool(confidence_info and confidence_info[3] == 1)

        if confidence_is_notnull:
            conn.execute(text("PRAGMA foreign_keys=OFF"))
            conn.execute(
                text(
                    """
                    CREATE TABLE predictions_migrated (
                        id INTEGER NOT NULL PRIMARY KEY,
                        age INTEGER NOT NULL,
                        gender VARCHAR NOT NULL,
                        bmi FLOAT NOT NULL,
                        glucose FLOAT NOT NULL,
                        blood_pressure FLOAT NOT NULL,
                        predicted_disease VARCHAR NOT NULL,
                        confidence FLOAT,
                        reason TEXT,
                        recommendation TEXT,
                        disclaimer TEXT,
                        risk_level VARCHAR(50),
                        recommended_specialty VARCHAR(120),
                        model_used VARCHAR(120),
                        created_at DATETIME,
                        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
                    )
                    """
                )
            )
            conn.execute(
                text(
                    """
                    INSERT INTO predictions_migrated (
                        id, age, gender, bmi, glucose, blood_pressure,
                        predicted_disease, confidence, user_id
                    )
                    SELECT
                        id, age, gender, bmi, glucose, blood_pressure,
                        predicted_disease, confidence, user_id
                    FROM predictions
                    WHERE user_id IS NOT NULL
                    """
                )
            )
            conn.execute(text("DROP TABLE predictions"))
            conn.execute(
                text("ALTER TABLE predictions_migrated RENAME TO predictions")
            )
            conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_predictions_id ON predictions (id)"
                )
            )
            conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_predictions_user_id ON predictions (user_id)"
                )
            )
            conn.execute(text("PRAGMA foreign_keys=ON"))
        else:
            missing_columns = {
                "reason": "TEXT",
                "recommendation": "TEXT",
                "disclaimer": "TEXT",
                "risk_level": "VARCHAR(50)",
                "recommended_specialty": "VARCHAR(120)",
                "model_used": "VARCHAR(120)",
                "created_at": "DATETIME",
            }
            for col_name, col_type in missing_columns.items():
                if col_name not in pred_cols:
                    conn.execute(
                        text(
                            f"ALTER TABLE predictions ADD COLUMN {col_name} {col_type}"
                        )
                    )


def init_db() -> None:
    """Create database tables and apply non-destructive schema upgrades."""
    import app.models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _migrate_sqlite_schema()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
