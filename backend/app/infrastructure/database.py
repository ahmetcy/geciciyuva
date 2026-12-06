from math import asin, cos, radians, sin, sqrt

from sqlalchemy import (
    JSON, BigInteger, CheckConstraint, Column, Date, Float, ForeignKey, ForeignKeyConstraint,
    Index, Integer, MetaData, String, Table, UniqueConstraint, create_engine, event,
)
from sqlalchemy.pool import StaticPool

metadata = MetaData()
write_lock = Table("write_lock", metadata, Column("id", Integer, primary_key=True))
households = Table(
    "households", metadata,
    Column("id", String(64), primary_key=True),
    Column("display_name", String(120), nullable=False),
    Column("household_type", String(12), nullable=False),
    Column("household_size", Integer, nullable=False),
    Column("monthly_budget", Integer, nullable=False),
    Column("current_location", String(180), nullable=False),
    Column("work_location", String(180)),
    Column("school_location", String(180)),
    Column("max_travel_minutes", Integer, nullable=False),
    Column("accessibility_needs", JSON, nullable=False),
    CheckConstraint("household_size > 0 AND monthly_budget > 0 AND max_travel_minutes > 0"),
)
evacuations = Table(
    "evacuations", metadata,
    Column("household_id", ForeignKey("households.id"), primary_key=True),
    Column("district", String(80), nullable=False),
    Column("neighborhood", String(80), nullable=False),
    Column("deadline", Date, nullable=False, index=True),
)
housing = Table(
    "housing", metadata,
    Column("id", String(64), primary_key=True),
    Column("owner_id", String(64), nullable=False, index=True),
    Column("title", String(160), nullable=False),
    Column("district", String(80), nullable=False),
    Column("neighborhood", String(80), nullable=False),
    Column("rent", Integer, nullable=False),
    Column("rooms", String(40), nullable=False),
    Column("available_from", Date, nullable=False),
    Column("features", JSON, nullable=False),
    Column("demo_travel_minutes", Integer, nullable=False),
    Column("status", String(12), nullable=False),
    Column("latitude", Float),
    Column("longitude", Float),
    CheckConstraint("rent > 0 AND demo_travel_minutes >= 0"),
    CheckConstraint("status IN ('draft', 'published')"),
    CheckConstraint("(latitude IS NULL) = (longitude IS NULL)"),
    CheckConstraint("latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180"),
)
Index("ix_housing_candidate_filter", housing.c.status, housing.c.rent, housing.c.available_from)

carriers = Table(
    "carriers", metadata,
    Column("id", String(64), primary_key=True),
    Column("name", String(120), nullable=False),
)
capacities = Table(
    "carrier_capacities", metadata,
    Column("carrier_id", ForeignKey("carriers.id"), primary_key=True),
    Column("day", Date, primary_key=True, index=True),
    Column("capacity", Integer, nullable=False),
    Column("price", Integer),
    Column("note", String(280)),
    CheckConstraint("capacity >= 0 AND (price IS NULL OR price >= 0)"),
)
matches = Table(
    "matches", metadata,
    Column("id", String(64), primary_key=True),
    Column("household_id", ForeignKey("households.id"), nullable=False),
    Column("listing_id", ForeignKey("housing.id"), nullable=False, index=True),
    Column("score", Integer, nullable=False),
    Column("status", String(24), nullable=False),
    UniqueConstraint("household_id", "listing_id"),
    CheckConstraint("score BETWEEN 0 AND 100"),
    CheckConstraint("status IN ('pending_owner', 'household_declined', 'owner_declined', 'approved')"),
)
active = matches.c.status.in_(("pending_owner", "approved"))
approved = matches.c.status == "approved"
Index("uq_active_household", matches.c.household_id, unique=True, postgresql_where=active, sqlite_where=active)
Index("uq_approved_listing", matches.c.listing_id, unique=True, postgresql_where=approved, sqlite_where=approved)

moves = Table(
    "moves", metadata,
    Column("match_id", ForeignKey("matches.id"), primary_key=True),
    Column("carrier_id", String(64), nullable=False),
    Column("day", Date, nullable=False),
    Column("price", Integer),
    Column("status", String(12), nullable=False),
    ForeignKeyConstraint(("carrier_id", "day"), ("carrier_capacities.carrier_id", "carrier_capacities.day")),
    CheckConstraint("status IN ('scheduled', 'confirmed', 'completed')"),
)
Index("ix_moves_carrier_day", moves.c.carrier_id, moves.c.day)


account_profiles = Table(
    "account_profiles", metadata,
    Column("role", String(16), primary_key=True),
    Column("actor_id", String(64), primary_key=True),
    Column("display_name", String(120), nullable=False),
    Column("contact_phone", String(32)),
)
user_accounts = Table(
    "user_accounts", metadata,
    Column("id", String(64), primary_key=True),
    Column("username", String(120), nullable=False, unique=True),
    Column("role", String(16), nullable=False),
    Column("actor_id", String(64), nullable=False),
    Column("password_hash", String(256), nullable=False),
    UniqueConstraint("role", "actor_id"),
)
refresh_sessions = Table(
    "refresh_sessions", metadata,
    Column("id", String(64), primary_key=True),
    Column("user_id", ForeignKey("user_accounts.id"), nullable=False, index=True),
    Column("token_digest", String(64), nullable=False),
    Column("expires_at", BigInteger, nullable=False),
)
notifications = Table(
    "notifications", metadata,
    Column("id", String(64), primary_key=True),
    Column("role", String(16), nullable=False),
    Column("actor_id", String(64), nullable=False),
    Column("title", String(120), nullable=False),
    Column("message", String(420), nullable=False),
    Column("created_at_ms", BigInteger, nullable=False),
    Column("read_at_ms", BigInteger),
)
Index("ix_notifications_recipient", notifications.c.role, notifications.c.actor_id, notifications.c.created_at_ms)
recommendation_state = Table(
    "recommendation_state", metadata,
    Column("id", Integer, primary_key=True),
    Column("version", BigInteger, nullable=False),
)


def great_circle_meters(latitude, longitude, target_latitude, target_longitude):
    if latitude is None or longitude is None:
        return None
    lat1, lon1, lat2, lon2 = map(radians, (latitude, longitude, target_latitude, target_longitude))
    a = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2
    return 2 * 6_371_000 * asin(sqrt(min(1, a)))


def make_engine(url: str):
    options = {"pool_pre_ping": True}
    if url.startswith("sqlite") and (url.endswith(":memory:") or url.endswith("://")):
        options.update(poolclass=StaticPool, connect_args={"check_same_thread": False})
    engine = create_engine(url, **options)
    if engine.dialect.name == "sqlite":
        @event.listens_for(engine, "connect")
        def setup_sqlite(dbapi_connection, _):
            dbapi_connection.execute("PRAGMA foreign_keys = ON")
            dbapi_connection.execute("PRAGMA busy_timeout = 10000")
            dbapi_connection.create_function("great_circle_meters", 4, great_circle_meters, deterministic=True)

    return engine


def initialize_schema(connection):
    postgres = connection.dialect.name == "postgresql"
    if postgres:
        connection.exec_driver_sql("SELECT pg_advisory_xact_lock(4962026)")
        connection.exec_driver_sql("CREATE EXTENSION IF NOT EXISTS postgis")
        schema = connection.exec_driver_sql("SELECT current_schema()").scalar_one()
        # Check for tables in the selected schema, even when another is on the search path.
        connection.execution_options(schema_translate_map={None: schema})
    metadata.create_all(connection)
    if postgres:
        connection.exec_driver_sql("""
            ALTER TABLE housing ADD COLUMN IF NOT EXISTS location geography(Point, 4326)
                GENERATED ALWAYS AS (
                    ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
                ) STORED
        """)
        connection.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_housing_location ON housing USING GIST (location)")
    connection.exec_driver_sql("INSERT INTO write_lock (id) VALUES (1) ON CONFLICT (id) DO NOTHING")
    connection.exec_driver_sql(
        "INSERT INTO recommendation_state (id, version) VALUES (1, 1) ON CONFLICT (id) DO NOTHING"
    )
